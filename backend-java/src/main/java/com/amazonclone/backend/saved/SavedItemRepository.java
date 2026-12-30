package com.amazonclone.backend.saved;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SavedItemRepository extends JpaRepository<SavedItem, Long> {

    List<SavedItem> findByUserIdOrderBySavedAtDesc(Long userId);

    Optional<SavedItem> findByUserIdAndProductId(Long userId, Long productId);

    long countByUserId(Long userId);
}
