package com.amazonclone.backend.wishlist;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface WishlistRepository extends JpaRepository<WishlistItem, Long> {

    /**
     * Fetches the product with the row. Without the join the product is a lazy proxy
     * and serialising the response outside a transaction fails.
     */
    @Query("select w from WishlistItem w join fetch w.product where w.user.id = :userId order by w.addedAt desc")
    List<WishlistItem> findByUserWithProduct(@Param("userId") Long userId);

    Optional<WishlistItem> findByUserIdAndProductId(Long userId, Long productId);

    long countByUserId(Long userId);
}
