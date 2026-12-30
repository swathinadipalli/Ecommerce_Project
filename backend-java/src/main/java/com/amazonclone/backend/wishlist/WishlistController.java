package com.amazonclone.backend.wishlist;

import com.amazonclone.backend.product.Product;
import com.amazonclone.backend.product.ProductDto;
import com.amazonclone.backend.product.ProductRepository;
import com.amazonclone.backend.common.NotFoundException;
import com.amazonclone.backend.security.CurrentUser;
import com.amazonclone.backend.user.User;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/wishlist")
public class WishlistController {

    private final WishlistRepository wishlistRepository;
    private final ProductRepository productRepository;
    private final CurrentUser currentUser;

    public WishlistController(WishlistRepository wishlistRepository, ProductRepository productRepository,
                              CurrentUser currentUser) {
        this.wishlistRepository = wishlistRepository;
        this.productRepository = productRepository;
        this.currentUser = currentUser;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<ProductDto> list(Authentication authentication) {
        User user = currentUser.get(authentication);
        return wishlistRepository.findByUserWithProduct(user.getId()).stream()
                .map(w -> ProductDto.from(w.getProduct())).toList();
    }

    @PostMapping("/{productId}")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public void add(@PathVariable Long productId, Authentication authentication) {
        User user = currentUser.get(authentication);
        if (wishlistRepository.findByUserIdAndProductId(user.getId(), productId).isPresent()) return;
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new NotFoundException("Product " + productId + " not found"));
        WishlistItem item = new WishlistItem();
        item.setUser(user);
        item.setProduct(product);
        wishlistRepository.save(item);
    }

    @DeleteMapping("/{productId}")
    @Transactional
    public void remove(@PathVariable Long productId, Authentication authentication) {
        User user = currentUser.get(authentication);
        wishlistRepository.findByUserIdAndProductId(user.getId(), productId)
                .ifPresent(wishlistRepository::delete);
    }
}
