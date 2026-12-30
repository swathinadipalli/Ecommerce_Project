package com.amazonclone.backend.cart;

import com.amazonclone.backend.cart.CartDtos.CartDto;
import com.amazonclone.backend.cart.CartDtos.CartLine;
import com.amazonclone.backend.common.BadRequestException;
import com.amazonclone.backend.common.NotFoundException;
import com.amazonclone.backend.pricing.Pricing;
import com.amazonclone.backend.product.Product;
import com.amazonclone.backend.product.ProductRepository;
import com.amazonclone.backend.saved.SavedItem;
import com.amazonclone.backend.saved.SavedItemRepository;
import com.amazonclone.backend.user.User;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class CartService {

    private final CartRepository cartRepository;
    private final SavedItemRepository savedRepository;
    private final ProductRepository productRepository;
    private final Pricing pricing;

    public CartService(CartRepository cartRepository, SavedItemRepository savedRepository,
                       ProductRepository productRepository, Pricing pricing) {
        this.cartRepository = cartRepository;
        this.savedRepository = savedRepository;
        this.productRepository = productRepository;
        this.pricing = pricing;
    }

    @Transactional(readOnly = true)
    public CartDto get(User user) {
        return toDto(user);
    }

    @Transactional
    public CartDto add(User user, Long productId, int quantity) {
        Product product = product(productId);
        CartItem item = cartRepository.findByUserIdAndProductId(user.getId(), productId)
                .orElseGet(() -> {
                    CartItem created = new CartItem();
                    created.setUser(user);
                    created.setProduct(product);
                    created.setQuantity(0);
                    return created;
                });
        int newQty = item.getQuantity() + quantity;
        requireStock(product, newQty);
        item.setQuantity(newQty);
        cartRepository.save(item);
        return toDto(user);
    }

    @Transactional
    public CartDto setQuantity(User user, Long productId, int quantity) {
        CartItem item = cartRepository.findByUserIdAndProductId(user.getId(), productId)
                .orElseThrow(() -> new NotFoundException("That item is not in your cart"));
        if (quantity == 0) {
            cartRepository.delete(item);
        } else {
            requireStock(item.getProduct(), quantity);
            item.setQuantity(quantity);
            cartRepository.save(item);
        }
        return toDto(user);
    }

    @Transactional
    public CartDto remove(User user, Long productId) {
        cartRepository.findByUserIdAndProductId(user.getId(), productId).ifPresent(cartRepository::delete);
        return toDto(user);
    }

    @Transactional
    public CartDto clear(User user) {
        cartRepository.deleteAll(cartRepository.findByUserIdOrderByIdAsc(user.getId()));
        return toDto(user);
    }

    /** Moves a cart line into "saved for later", keeping its quantity. */
    @Transactional
    public CartDto saveForLater(User user, Long productId) {
        CartItem item = cartRepository.findByUserIdAndProductId(user.getId(), productId)
                .orElseThrow(() -> new NotFoundException("That item is not in your cart"));
        SavedItem saved = savedRepository.findByUserIdAndProductId(user.getId(), productId)
                .orElseGet(() -> {
                    SavedItem created = new SavedItem();
                    created.setUser(user);
                    created.setProduct(item.getProduct());
                    return created;
                });
        saved.setQuantity(item.getQuantity());
        savedRepository.save(saved);
        cartRepository.delete(item);
        return toDto(user);
    }

    /** Moves a saved item back into the cart. */
    @Transactional
    public CartDto moveToCart(User user, Long productId) {
        SavedItem saved = savedRepository.findByUserIdAndProductId(user.getId(), productId)
                .orElseThrow(() -> new NotFoundException("That item is not in your saved list"));
        Product product = saved.getProduct();
        requireStock(product, saved.getQuantity());

        CartItem item = cartRepository.findByUserIdAndProductId(user.getId(), productId)
                .orElseGet(() -> {
                    CartItem created = new CartItem();
                    created.setUser(user);
                    created.setProduct(product);
                    created.setQuantity(0);
                    return created;
                });
        int newQty = Math.min(item.getQuantity() + saved.getQuantity(), product.getStock());
        item.setQuantity(Math.max(newQty, 1));
        cartRepository.save(item);
        savedRepository.delete(saved);
        return toDto(user);
    }

    @Transactional
    public CartDto removeSaved(User user, Long productId) {
        savedRepository.findByUserIdAndProductId(user.getId(), productId).ifPresent(savedRepository::delete);
        return toDto(user);
    }

    private void requireStock(Product product, int wanted) {
        if (product.getStock() <= 0) {
            throw new BadRequestException("\"" + product.getTitle() + "\" is out of stock");
        }
        if (wanted > product.getStock()) {
            throw new BadRequestException("Only " + product.getStock() + " of \""
                    + product.getTitle() + "\" left in stock");
        }
    }

    private Product product(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Product not found"));
    }

    private CartDto toDto(User user) {
        List<CartLine> lines = cartRepository.findByUserIdOrderByIdAsc(user.getId()).stream()
                .map(i -> line(i.getProduct(), i.getQuantity()))
                .toList();
        List<CartLine> saved = savedRepository.findByUserIdOrderBySavedAtDesc(user.getId()).stream()
                .map(s -> line(s.getProduct(), s.getQuantity()))
                .toList();

        BigDecimal subtotal = lines.stream().map(CartLine::lineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        Pricing.Totals totals = pricing.totals(subtotal);
        int count = lines.stream().mapToInt(CartLine::quantity).sum();

        return new CartDto(lines, count, totals.subtotal(), totals.shippingFee(), totals.tax(),
                totals.total(), pricing.amountToFreeShipping(subtotal),
                totals.shippingFee().signum() == 0 && subtotal.signum() > 0, saved);
    }

    private CartLine line(Product p, int quantity) {
        return new CartLine(p.getId(), p.getTitle(), p.getBrand(), p.getAttribute(), p.primaryImage(),
                p.getPrice(), p.getOldPrice(), quantity, p.getStock(), p.getStock() > 0,
                p.getPrice().multiply(BigDecimal.valueOf(quantity)));
    }
}
