package com.amazonclone.backend.product;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

/** Body for admin create/update of a product. */
public record ProductRequest(
        @NotBlank(message = "Title is required") @Size(max = 200) String title,
        @Size(max = 4000) String description,
        @Size(max = 120) String brand,
        @NotBlank(message = "Category is required") String category,
        @Size(max = 120) String attribute,
        @Size(max = 40) String badge,
        @NotNull(message = "Price is required")
        @DecimalMin(value = "0.01", message = "Price must be greater than zero") BigDecimal price,
        BigDecimal oldPrice,
        @Size(max = 8, message = "A product can have at most 8 images") List<String> images,
        @Min(value = 0, message = "Stock cannot be negative") int stock
) {
}
