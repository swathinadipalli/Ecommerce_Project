package com.amazonclone.backend.order;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {

    List<Order> findByUserIdOrderByCreatedAtDesc(Long userId);

    List<Order> findAllByOrderByCreatedAtDesc();

    Optional<Order> findByIdAndUserId(Long id, Long userId);

    long countByUserId(Long userId);

    long countByStatus(OrderStatus status);

    @Query("select coalesce(sum(o.total), 0) from Order o where o.status <> com.amazonclone.backend.order.OrderStatus.CANCELLED")
    BigDecimal totalRevenue();

    /** True when this customer has a non-cancelled order containing the product. */
    @Query("""
           select count(i) > 0 from OrderItem i
           where i.order.user.id = :userId
             and i.product.id = :productId
             and i.order.status <> com.amazonclone.backend.order.OrderStatus.CANCELLED
           """)
    boolean hasPurchased(Long userId, Long productId);
}
