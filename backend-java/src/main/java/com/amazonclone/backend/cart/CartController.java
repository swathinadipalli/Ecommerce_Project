package com.amazonclone.backend.cart;

import com.amazonclone.backend.cart.CartDtos.AddRequest;
import com.amazonclone.backend.cart.CartDtos.CartDto;
import com.amazonclone.backend.cart.CartDtos.QuantityRequest;
import com.amazonclone.backend.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartService cartService;
    private final CurrentUser currentUser;

    public CartController(CartService cartService, CurrentUser currentUser) {
        this.cartService = cartService;
        this.currentUser = currentUser;
    }

    @GetMapping
    public CartDto get(Authentication auth) {
        return cartService.get(currentUser.get(auth));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CartDto add(@Valid @RequestBody AddRequest req, Authentication auth) {
        return cartService.add(currentUser.get(auth), req.productId(), req.quantity());
    }

    @PatchMapping("/{productId}")
    public CartDto setQuantity(@PathVariable Long productId, @Valid @RequestBody QuantityRequest req,
                               Authentication auth) {
        return cartService.setQuantity(currentUser.get(auth), productId, req.quantity());
    }

    @DeleteMapping("/{productId}")
    public CartDto remove(@PathVariable Long productId, Authentication auth) {
        return cartService.remove(currentUser.get(auth), productId);
    }

    @DeleteMapping
    public CartDto clear(Authentication auth) {
        return cartService.clear(currentUser.get(auth));
    }

    @PostMapping("/{productId}/save-for-later")
    public CartDto saveForLater(@PathVariable Long productId, Authentication auth) {
        return cartService.saveForLater(currentUser.get(auth), productId);
    }

    @PostMapping("/saved/{productId}/move-to-cart")
    public CartDto moveToCart(@PathVariable Long productId, Authentication auth) {
        return cartService.moveToCart(currentUser.get(auth), productId);
    }

    @DeleteMapping("/saved/{productId}")
    public CartDto removeSaved(@PathVariable Long productId, Authentication auth) {
        return cartService.removeSaved(currentUser.get(auth), productId);
    }
}
