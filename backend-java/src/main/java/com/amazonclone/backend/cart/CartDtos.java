package com.amazonclone.backend.cart;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.util.List;

public final class CartDtos {

    private CartDtos() {
    }

    public record AddRequest(
            @NotNull(message = "Product is required") Long productId,
            @Min(value = 1, message = "Quantity must be at least 1")
            @Max(value = 20, message = "You can order at most 20 of one item") int quantity) {
    }

    public record QuantityRequest(
            @Min(value = 0, message = "Quantity cannot be negative")
            @Max(value = 20, message = "You can order at most 20 of one item") int quantity) {
    }

    public record CartLine(Long productId, String title, String brand, String attribute, String imageUrl,
                           BigDecimal unitPrice, BigDecimal oldPrice, int quantity, int stock,
                           boolean inStock, BigDecimal lineTotal) {
    }

    /** Everything the cart page needs, including the money breakdown the checkout will use. */
    public record CartDto(
            List<CartLine> items,
            int itemCount,
            BigDecimal subtotal,
            BigDecimal shippingFee,
            BigDecimal tax,
            BigDecimal total,
            BigDecimal amountToFreeShipping,
            boolean freeShipping,
            List<CartLine> savedForLater) {
    }
}
