package com.amazonclone.backend.product;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "products", indexes = {
        @Index(name = "idx_product_category", columnList = "category"),
        @Index(name = "idx_product_brand", columnList = "brand")
})
@Getter
@Setter
@NoArgsConstructor
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(length = 4000)
    private String description;

    private String brand;

    @Column(nullable = false)
    private String category;

    /** Short variant label shown under the title, e.g. "Paperback" or "256 GB, Midnight". */
    private String attribute;

    /** Optional merchandising flag: BESTSELLER, DEAL, NEW, LIMITED. */
    private String badge;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    @Column(precision = 10, scale = 2)
    private BigDecimal oldPrice;

    /**
     * Gallery images, first one is the primary. Stored in their own table so a
     * product can carry several photos like the original store did.
     */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "product_images", joinColumns = @JoinColumn(name = "product_id"))
    @Column(name = "url", nullable = false, length = 500)
    @OrderColumn(name = "position")
    private List<String> images = new ArrayList<>();

    @Column(nullable = false)
    private int stock;

    /** Cached average of all review ratings (0 when there are no reviews). */
    @Column(nullable = false)
    private double avgRating;

    @Column(nullable = false)
    private int ratingCount;

    @Column(nullable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = Instant.now();
    }

    /** Convenience for listings, which only ever show one photo. */
    public String primaryImage() {
        return images.isEmpty() ? null : images.get(0);
    }
}
