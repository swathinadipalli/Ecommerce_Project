package com.amazonclone.backend.review;

import com.amazonclone.backend.review.ReviewDtos.ReviewDto;
import com.amazonclone.backend.review.ReviewDtos.ReviewRequest;
import com.amazonclone.backend.review.ReviewDtos.ReviewSummaryDto;
import com.amazonclone.backend.security.CurrentUser;
import com.amazonclone.backend.user.User;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/products/{productId}/reviews")
public class ReviewController {

    private final ReviewService reviewService;
    private final CurrentUser currentUser;

    public ReviewController(ReviewService reviewService, CurrentUser currentUser) {
        this.reviewService = reviewService;
        this.currentUser = currentUser;
    }

    /** Public: anyone can read reviews. Signed-in callers also learn whether they may review. */
    @GetMapping
    public ReviewSummaryDto list(@PathVariable Long productId, Authentication auth) {
        return reviewService.summary(productId, viewer(auth));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReviewDto add(@PathVariable Long productId, @Valid @RequestBody ReviewRequest req,
                         Authentication auth) {
        return reviewService.add(productId, currentUser.get(auth), req);
    }

    @PutMapping
    public ReviewDto update(@PathVariable Long productId, @Valid @RequestBody ReviewRequest req,
                            Authentication auth) {
        return reviewService.update(productId, currentUser.get(auth), req);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long productId, Authentication auth) {
        reviewService.delete(productId, currentUser.get(auth));
    }

    private User viewer(Authentication auth) {
        if (auth == null || auth instanceof AnonymousAuthenticationToken || !auth.isAuthenticated()) {
            return null;
        }
        return currentUser.get(auth);
    }
}
