package com.amazonclone.backend.order;

import com.amazonclone.backend.address.Address;
import com.amazonclone.backend.address.AddressRepository;
import com.amazonclone.backend.cart.CartItem;
import com.amazonclone.backend.cart.CartRepository;
import com.amazonclone.backend.common.BadRequestException;
import com.amazonclone.backend.common.NotFoundException;
import com.amazonclone.backend.notify.MailService;
import com.amazonclone.backend.order.OrderDtos.CheckoutRequest;
import com.amazonclone.backend.order.OrderDtos.OrderDto;
import com.amazonclone.backend.order.OrderDtos.OrderSummaryDto;
import com.amazonclone.backend.pricing.Pricing;
import com.amazonclone.backend.product.Product;
import com.amazonclone.backend.user.User;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

@Service
public class OrderService {

    /** Which status an order may move to next. Keeps the timeline honest. */
    private static final java.util.Map<OrderStatus, Set<OrderStatus>> ALLOWED = java.util.Map.of(
            OrderStatus.PLACED, EnumSet.of(OrderStatus.PROCESSING, OrderStatus.CANCELLED),
            OrderStatus.PROCESSING, EnumSet.of(OrderStatus.SHIPPED, OrderStatus.CANCELLED),
            OrderStatus.SHIPPED, EnumSet.of(OrderStatus.OUT_FOR_DELIVERY),
            OrderStatus.OUT_FOR_DELIVERY, EnumSet.of(OrderStatus.DELIVERED),
            OrderStatus.DELIVERED, EnumSet.noneOf(OrderStatus.class),
            OrderStatus.CANCELLED, EnumSet.noneOf(OrderStatus.class));

    private final OrderRepository orderRepository;
    private final CartRepository cartRepository;
    private final AddressRepository addressRepository;
    private final Pricing pricing;
    private final MailService mailService;

    public OrderService(OrderRepository orderRepository, CartRepository cartRepository,
                        AddressRepository addressRepository, Pricing pricing, MailService mailService) {
        this.orderRepository = orderRepository;
        this.cartRepository = cartRepository;
        this.addressRepository = addressRepository;
        this.pricing = pricing;
        this.mailService = mailService;
    }

    /** Turns the user's cart into an order, reserves stock and clears the cart. */
    @Transactional
    public OrderDto checkout(User user, CheckoutRequest req) {
        List<CartItem> cart = cartRepository.findByUserIdOrderByIdAsc(user.getId());
        if (cart.isEmpty()) {
            throw new BadRequestException("Your cart is empty");
        }

        Address address = addressRepository.findByIdAndUserId(req.addressId(), user.getId())
                .orElseThrow(() -> new BadRequestException("Choose a delivery address"));

        Order order = new Order();
        order.setOrderNumber("PENDING");
        order.setUser(user);
        applyAddress(order, address);
        applyPayment(order, req);

        BigDecimal subtotal = BigDecimal.ZERO;
        for (CartItem cartItem : cart) {
            Product product = cartItem.getProduct();
            if (cartItem.getQuantity() > product.getStock()) {
                throw new BadRequestException("\"" + product.getTitle() + "\" only has "
                        + product.getStock() + " left in stock. Please update your cart.");
            }
            product.setStock(product.getStock() - cartItem.getQuantity());

            OrderItem item = new OrderItem();
            item.setOrder(order);
            item.setProduct(product);
            item.setProductTitle(product.getTitle());
            item.setProductBrand(product.getBrand());
            item.setImageUrl(product.primaryImage());
            item.setUnitPrice(product.getPrice());
            item.setQuantity(cartItem.getQuantity());
            order.getItems().add(item);

            subtotal = subtotal.add(product.getPrice().multiply(BigDecimal.valueOf(cartItem.getQuantity())));
        }

        Pricing.Totals totals = pricing.totals(subtotal);
        order.setSubtotal(totals.subtotal());
        order.setShippingFee(totals.shippingFee());
        order.setTax(totals.tax());
        order.setTotal(totals.total());
        order.setEstimatedDelivery(LocalDate.now().plusDays(3));
        order.getEvents().add(new OrderEvent(order, OrderStatus.PLACED, "Order placed"));

        // Flush to obtain the generated id, then stamp the customer-facing number.
        Order saved = orderRepository.saveAndFlush(order);
        saved.setOrderNumber(OrderNumbers.forId(saved.getId()));
        saved = orderRepository.saveAndFlush(saved);

        cartRepository.deleteAll(cart);
        mailService.sendOrderConfirmation(saved);
        return OrderDto.from(saved);
    }

    @Transactional(readOnly = true)
    public List<OrderSummaryDto> myOrders(User user) {
        return orderRepository.findByUserIdOrderByCreatedAtDesc(user.getId()).stream()
                .map(OrderSummaryDto::from).toList();
    }

    @Transactional(readOnly = true)
    public OrderDto myOrder(User user, Long orderId) {
        return OrderDto.from(orderRepository.findByIdAndUserId(orderId, user.getId())
                .orElseThrow(() -> new NotFoundException("Order not found")));
    }

    /** Customers can cancel only before the order has shipped. */
    @Transactional
    public OrderDto cancel(User user, Long orderId) {
        Order order = orderRepository.findByIdAndUserId(orderId, user.getId())
                .orElseThrow(() -> new NotFoundException("Order not found"));
        if (order.getStatus() != OrderStatus.PLACED && order.getStatus() != OrderStatus.PROCESSING) {
            throw new BadRequestException("This order has already been dispatched and can no longer be cancelled");
        }
        return OrderDto.from(setStatus(order, OrderStatus.CANCELLED, "Cancelled by customer"));
    }

    @Transactional(readOnly = true)
    public List<OrderDto> allOrders() {
        return orderRepository.findAllByOrderByCreatedAtDesc().stream().map(OrderDto::from).toList();
    }

    /** Admin status change. Cancelling returns the stock to inventory. */
    @Transactional
    public OrderDto updateStatus(Long orderId, OrderStatus status, String note) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new NotFoundException("Order not found"));
        if (status == order.getStatus()) {
            throw new BadRequestException("This order is already " + label(status));
        }
        if (!ALLOWED.getOrDefault(order.getStatus(), Set.of()).contains(status)) {
            throw new BadRequestException("An order that is " + label(order.getStatus())
                    + " cannot move to " + label(status));
        }
        return OrderDto.from(setStatus(order, status, note));
    }

    private Order setStatus(Order order, OrderStatus status, String note) {
        if (status == OrderStatus.CANCELLED) {
            for (OrderItem item : order.getItems()) {
                Product p = item.getProduct();
                if (p != null) {
                    p.setStock(p.getStock() + item.getQuantity());
                }
            }
        }
        if (status == OrderStatus.DELIVERED) {
            order.setPaid(true);
            order.setEstimatedDelivery(LocalDate.now());
        }
        order.setStatus(status);
        String text = (note == null || note.isBlank()) ? defaultNote(status) : note.trim();
        order.getEvents().add(new OrderEvent(order, status, text));
        Order saved = orderRepository.save(order);
        mailService.sendStatusUpdate(saved, text);
        return saved;
    }

    private void applyAddress(Order order, Address a) {
        order.setFullName(a.getFullName());
        order.setPhone(a.getPhone());
        order.setAddressLine(a.getLine1());
        order.setAddressLine2(a.getLine2());
        order.setCity(a.getCity());
        order.setState(a.getState());
        order.setPostalCode(a.getPostalCode());
        order.setCountry(a.getCountry());
        order.setDeliveryNote(a.getDeliveryNote());
    }

    /**
     * Records how the customer chose to pay. For cards we keep only the last four
     * digits and the network, exactly what a receipt shows, and never the full number or CVV.
     */
    private void applyPayment(Order order, CheckoutRequest req) {
        order.setPaymentMethod(req.paymentMethod().name());
        if (req.paymentMethod() == OrderDtos.PaymentMethod.CARD) {
            String digits = req.cardNumber() == null ? "" : req.cardNumber().replaceAll("\\D", "");
            if (digits.length() < 12) {
                throw new BadRequestException("Enter a valid card number");
            }
            if (req.cardExpiry() == null || req.cardExpiry().isBlank()) {
                throw new BadRequestException("Enter the card expiry date");
            }
            if (req.cardCvv() == null || req.cardCvv().isBlank()) {
                throw new BadRequestException("Enter the card security code");
            }
            order.setCardLast4(digits.substring(digits.length() - 4));
            order.setCardBrand(cardBrand(digits));
            order.setPaid(true);
        } else {
            order.setPaid(false);
        }
    }

    private String cardBrand(String digits) {
        if (digits.startsWith("4")) return "Visa";
        if (digits.matches("^5[1-5].*") || digits.matches("^2[2-7].*")) return "Mastercard";
        if (digits.matches("^3[47].*")) return "American Express";
        if (digits.startsWith("6")) return "Discover";
        return "Card";
    }

    private String label(OrderStatus status) {
        return status.name().toLowerCase().replace('_', ' ');
    }

    private String defaultNote(OrderStatus status) {
        return switch (status) {
            case PLACED -> "Order placed";
            case PROCESSING -> "We are preparing your order";
            case SHIPPED -> "Your order has been dispatched";
            case OUT_FOR_DELIVERY -> "Out for delivery";
            case DELIVERED -> "Delivered";
            case CANCELLED -> "Order cancelled";
        };
    }
}
