package com.amazonclone.backend.admin;

import com.amazonclone.backend.order.OrderDtos.OrderDto;
import com.amazonclone.backend.order.OrderDtos.StatusUpdateRequest;
import com.amazonclone.backend.order.OrderRepository;
import com.amazonclone.backend.order.OrderService;
import com.amazonclone.backend.order.OrderStatus;
import com.amazonclone.backend.product.ProductDto;
import com.amazonclone.backend.product.ProductRepository;
import com.amazonclone.backend.product.ProductRequest;
import com.amazonclone.backend.product.ProductService;
import com.amazonclone.backend.user.UserRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Everything here requires the ADMIN role (see SecurityConfig). */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private static final int LOW_STOCK_THRESHOLD = 5;

    private final ProductService productService;
    private final ProductRepository productRepository;
    private final OrderService orderService;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;

    public AdminController(ProductService productService, ProductRepository productRepository,
                           OrderService orderService, OrderRepository orderRepository,
                           UserRepository userRepository) {
        this.productService = productService;
        this.productRepository = productRepository;
        this.orderService = orderService;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/stats")
    public Map<String, Object> stats() {
        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("revenue", orderRepository.totalRevenue());
        stats.put("orders", orderRepository.count());
        stats.put("products", productRepository.count());
        stats.put("users", userRepository.count());
        stats.put("lowStock", productRepository.countByStockLessThanEqual(LOW_STOCK_THRESHOLD));

        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (OrderStatus status : OrderStatus.values()) {
            byStatus.put(status.name(), orderRepository.countByStatus(status));
        }
        stats.put("ordersByStatus", byStatus);
        return stats;
    }

    @GetMapping("/orders")
    public List<OrderDto> orders() {
        return orderService.allOrders();
    }

    @PatchMapping("/orders/{id}/status")
    public OrderDto updateStatus(@PathVariable Long id, @Valid @RequestBody StatusUpdateRequest req) {
        return orderService.updateStatus(id, req.status(), req.note());
    }

    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    public ProductDto createProduct(@Valid @RequestBody ProductRequest req) {
        return productService.create(req);
    }

    @PutMapping("/products/{id}")
    public ProductDto updateProduct(@PathVariable Long id, @Valid @RequestBody ProductRequest req) {
        return productService.update(id, req);
    }

    @DeleteMapping("/products/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteProduct(@PathVariable Long id) {
        productService.delete(id);
    }
}
