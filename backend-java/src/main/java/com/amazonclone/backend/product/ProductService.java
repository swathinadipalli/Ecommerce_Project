package com.amazonclone.backend.product;

import com.amazonclone.backend.common.BadRequestException;
import com.amazonclone.backend.common.NotFoundException;
import com.amazonclone.backend.common.PageResponse;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Service
public class ProductService {

    private final ProductRepository productRepository;

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    /** Search, filter, sort and paginate products. All parameters are optional. */
    @Transactional(readOnly = true)
    public PageResponse<ProductDto> search(String q, String category, String brand, BigDecimal minPrice,
                                           BigDecimal maxPrice, Double minRating, Boolean inStockOnly,
                                           Boolean dealsOnly, String sort, int page, int size) {
        Specification<Product> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (q != null && !q.isBlank()) {
                String like = "%" + q.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("title")), like),
                        cb.like(cb.lower(cb.coalesce(root.get("brand"), "")), like),
                        cb.like(cb.lower(cb.coalesce(root.get("category"), "")), like),
                        cb.like(cb.lower(cb.coalesce(root.get("description"), "")), like)));
            }
            if (category != null && !category.isBlank() && !"All".equalsIgnoreCase(category)) {
                predicates.add(cb.equal(cb.lower(root.get("category")), category.trim().toLowerCase()));
            }
            if (brand != null && !brand.isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("brand")), brand.trim().toLowerCase()));
            }
            if (minPrice != null) predicates.add(cb.greaterThanOrEqualTo(root.get("price"), minPrice));
            if (maxPrice != null) predicates.add(cb.lessThanOrEqualTo(root.get("price"), maxPrice));
            if (minRating != null) predicates.add(cb.greaterThanOrEqualTo(root.get("avgRating"), minRating));
            if (Boolean.TRUE.equals(inStockOnly)) predicates.add(cb.greaterThan(root.get("stock"), 0));
            if (Boolean.TRUE.equals(dealsOnly)) {
                predicates.add(cb.and(
                        cb.isNotNull(root.get("oldPrice")),
                        cb.greaterThan(root.get("oldPrice"), root.get("price"))));
            }
            return predicates.isEmpty() ? cb.conjunction() : cb.and(predicates.toArray(new Predicate[0]));
        };

        Sort order = switch (sort == null ? "" : sort) {
            case "price_asc" -> Sort.by("price").ascending();
            case "price_desc" -> Sort.by("price").descending();
            case "rating" -> Sort.by("avgRating").descending().and(Sort.by("ratingCount").descending());
            case "newest" -> Sort.by("createdAt").descending();
            case "popular" -> Sort.by("ratingCount").descending();
            default -> Sort.by("id").ascending();
        };

        int safeSize = Math.min(Math.max(size, 1), 48);
        Page<Product> result = productRepository.findAll(spec,
                PageRequest.of(Math.max(page, 0), safeSize, order));
        return new PageResponse<>(
                result.map(ProductDto::from).getContent(),
                result.getNumber(), result.getSize(),
                result.getTotalElements(), result.getTotalPages());
    }

    @Transactional(readOnly = true)
    public ProductDto get(Long id) {
        return ProductDto.from(find(id));
    }

    @Transactional(readOnly = true)
    public List<String> categories() {
        return productRepository.findDistinctCategories();
    }

    @Transactional(readOnly = true)
    public List<String> brands(String category) {
        return (category == null || category.isBlank())
                ? productRepository.findDistinctBrands()
                : productRepository.findDistinctBrandsByCategory(category);
    }

    /** Other products in the same category, used for "related items". */
    @Transactional(readOnly = true)
    public List<ProductDto> related(Long id, int limit) {
        Product product = find(id);
        List<Product> sameCategory = productRepository.findRelated(product.getCategory(), id,
                PageRequest.of(0, Math.min(Math.max(limit, 1), 12)));
        return sameCategory.stream().map(ProductDto::from).toList();
    }

    @Transactional
    public ProductDto create(ProductRequest req) {
        Product p = new Product();
        apply(p, req);
        return ProductDto.from(productRepository.save(p));
    }

    @Transactional
    public ProductDto update(Long id, ProductRequest req) {
        Product p = find(id);
        apply(p, req);
        return ProductDto.from(productRepository.save(p));
    }

    @Transactional
    public void delete(Long id) {
        productRepository.delete(find(id));
    }

    /** Package-visible so review and order services can load products. */
    Product find(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Product " + id + " not found"));
    }

    private void apply(Product p, ProductRequest req) {
        if (req.oldPrice() != null && req.oldPrice().compareTo(req.price()) < 0) {
            throw new BadRequestException("The old price cannot be lower than the current price");
        }
        p.setTitle(req.title().trim());
        p.setDescription(trimOrNull(req.description()));
        p.setBrand(trimOrNull(req.brand()));
        p.setCategory(req.category().trim());
        p.setAttribute(trimOrNull(req.attribute()));
        p.setBadge(trimOrNull(req.badge()));
        p.setPrice(req.price());
        p.setOldPrice(req.oldPrice());
        p.setStock(req.stock());

        List<String> images = req.images() == null ? List.of() : req.images().stream()
                .filter(s -> s != null && !s.isBlank())
                .map(String::trim)
                .distinct()
                .toList();
        p.getImages().clear();
        p.getImages().addAll(images);
    }

    private String trimOrNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
