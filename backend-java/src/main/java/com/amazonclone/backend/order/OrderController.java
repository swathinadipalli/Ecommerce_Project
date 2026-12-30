package com.amazonclone.backend.order;

import com.amazonclone.backend.order.OrderDtos.CheckoutRequest;
import com.amazonclone.backend.order.OrderDtos.OrderDto;
import com.amazonclone.backend.order.OrderDtos.OrderSummaryDto;
import com.amazonclone.backend.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;
    private final CurrentUser currentUser;

    public OrderController(OrderService orderService, CurrentUser currentUser) {
        this.orderService = orderService;
        this.currentUser = currentUser;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderDto checkout(@Valid @RequestBody CheckoutRequest req, Authentication auth) {
        return orderService.checkout(currentUser.get(auth), req);
    }

    @GetMapping
    public List<OrderSummaryDto> myOrders(Authentication auth) {
        return orderService.myOrders(currentUser.get(auth));
    }

    @GetMapping("/{id}")
    public OrderDto myOrder(@PathVariable Long id, Authentication auth) {
        return orderService.myOrder(currentUser.get(auth), id);
    }

    @PostMapping("/{id}/cancel")
    public OrderDto cancel(@PathVariable Long id, Authentication auth) {
        return orderService.cancel(currentUser.get(auth), id);
    }
}
