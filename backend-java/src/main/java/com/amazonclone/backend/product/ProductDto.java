package com.amazonclone.backend.product;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record ProductDto(
        Long id,
        String title,
        String description,
        String brand,
        String category,
        String attribute,
        String badge,
        BigDecimal price,
        BigDecimal oldPrice,
        Integer discountPercent,
        String imageUrl,
        List<String> images,
        int stock,
        boolean inStock,
        double avgRating,
        int ratingCount,
        Instant createdAt
) {
    public static ProductDto from(Product p) {
        return new ProductDto(
                p.getId(), p.getTitle(), p.getDescription(), p.getBrand(), p.getCategory(),
                p.getAttribute(), p.getBadge(), p.getPrice(), p.getOldPrice(), discount(p),
                p.primaryImage(), List.copyOf(p.getImages()),
                p.getStock(), p.getStock() > 0,
                p.getAvgRating(), p.getRatingCount(), p.getCreatedAt());
    }

    /** Whole-number percentage off, or null when there is no genuine saving. */
    private static Integer discount(Product p) {
        if (p.getOldPrice() == null || p.getPrice() == null) return null;
        if (p.getOldPrice().compareTo(p.getPrice()) <= 0) return null;
        return p.getOldPrice().subtract(p.getPrice())
                .multiply(BigDecimal.valueOf(100))
                .divide(p.getOldPrice(), 0, java.math.RoundingMode.HALF_UP)
                .intValue();
    }
}
