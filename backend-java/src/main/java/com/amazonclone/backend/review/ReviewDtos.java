package com.amazonclone.backend.review;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.Map;

public final class ReviewDtos {

    private ReviewDtos() {
    }

    public record ReviewRequest(
            @Min(value = 1, message = "Choose a rating from 1 to 5")
            @Max(value = 5, message = "Choose a rating from 1 to 5") int rating,
            @Size(max = 120) String title,
            @Size(max = 2000, message = "Keep your review under 2000 characters") String comment) {
    }

    public record ReviewDto(Long id, String userName, String userAvatar, int rating, String title,
                            String comment, boolean verifiedPurchase, boolean mine,
                            Instant createdAt, Instant updatedAt) {
    }

    /**
     * The reviews plus the summary a shopper actually reads first: the average,
     * how many people rated it, and how those ratings are spread.
     */
    public record ReviewSummaryDto(
            double average,
            int total,
            Map<Integer, Long> breakdown,
            boolean canReview,
            boolean alreadyReviewed,
            List<ReviewDto> reviews) {
    }
}
