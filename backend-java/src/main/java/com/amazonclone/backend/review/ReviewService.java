package com.amazonclone.backend.review;

import com.amazonclone.backend.common.BadRequestException;
import com.amazonclone.backend.common.NotFoundException;
import com.amazonclone.backend.order.OrderRepository;
import com.amazonclone.backend.product.Product;
import com.amazonclone.backend.product.ProductRepository;
import com.amazonclone.backend.review.ReviewDtos.ReviewDto;
import com.amazonclone.backend.review.ReviewDtos.ReviewRequest;
import com.amazonclone.backend.review.ReviewDtos.ReviewSummaryDto;
import com.amazonclone.backend.user.User;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;

    public ReviewService(ReviewRepository reviewRepository, ProductRepository productRepository,
                         OrderRepository orderRepository) {
        this.reviewRepository = reviewRepository;
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
    }

    @Transactional(readOnly = true)
    public ReviewSummaryDto summary(Long productId, User viewer) {
        Product product = product(productId);
        List<Review> reviews = reviewRepository.findByProductIdOrderByCreatedAtDesc(productId);

        Map<Integer, Long> breakdown = new LinkedHashMap<>();
        for (int star = 5; star >= 1; star--) breakdown.put(star, 0L);
        for (Object[] row : reviewRepository.ratingBreakdown(productId)) {
            breakdown.put((Integer) row[0], (Long) row[1]);
        }

        Long viewerId = viewer == null ? null : viewer.getId();
        boolean alreadyReviewed = viewerId != null
                && reviewRepository.findByProductIdAndUserId(productId, viewerId).isPresent();

        List<ReviewDto> dtos = reviews.stream()
                .map(r -> toDto(r, viewerId))
                .toList();

        return new ReviewSummaryDto(
                round(product.getAvgRating()), product.getRatingCount(), breakdown,
                viewerId != null && !alreadyReviewed, alreadyReviewed, dtos);
    }

    @Transactional
    public ReviewDto add(Long productId, User user, ReviewRequest req) {
        Product product = product(productId);
        if (reviewRepository.findByProductIdAndUserId(productId, user.getId()).isPresent()) {
            throw new BadRequestException("You have already reviewed this product. You can edit your review instead.");
        }
        Review review = new Review();
        review.setProduct(product);
        review.setUser(user);
        apply(review, req);
        review.setVerifiedPurchase(orderRepository.hasPurchased(user.getId(), productId));
        reviewRepository.save(review);
        recalculate(product);
        return toDto(review, user.getId());
    }

    @Transactional
    public ReviewDto update(Long productId, User user, ReviewRequest req) {
        Review review = reviewRepository.findByProductIdAndUserId(productId, user.getId())
                .orElseThrow(() -> new NotFoundException("You have not reviewed this product yet"));
        apply(review, req);
        review.setUpdatedAt(java.time.Instant.now());
        reviewRepository.save(review);
        recalculate(review.getProduct());
        return toDto(review, user.getId());
    }

    @Transactional
    public void delete(Long productId, User user) {
        Review review = reviewRepository.findByProductIdAndUserId(productId, user.getId())
                .orElseThrow(() -> new NotFoundException("You have not reviewed this product yet"));
        Product product = review.getProduct();
        reviewRepository.delete(review);
        reviewRepository.flush();
        recalculate(product);
    }

    /** Keeps the cached rating on the product in step with its reviews. */
    private void recalculate(Product product) {
        reviewRepository.flush();
        product.setAvgRating(round(reviewRepository.averageRating(product.getId())));
        product.setRatingCount((int) reviewRepository.countByProductId(product.getId()));
        productRepository.save(product);
    }

    private void apply(Review review, ReviewRequest req) {
        review.setRating(req.rating());
        review.setTitle(req.title() == null || req.title().isBlank() ? null : req.title().trim());
        review.setComment(req.comment() == null || req.comment().isBlank() ? null : req.comment().trim());
    }

    private ReviewDto toDto(Review r, Long viewerId) {
        return new ReviewDto(r.getId(), r.getUser().getName(), r.getUser().getAvatarUrl(),
                r.getRating(), r.getTitle(), r.getComment(), r.isVerifiedPurchase(),
                viewerId != null && viewerId.equals(r.getUser().getId()),
                r.getCreatedAt(), r.getUpdatedAt());
    }

    private double round(double value) {
        return Math.round(value * 10.0) / 10.0;
    }

    private Product product(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Product not found"));
    }
}
