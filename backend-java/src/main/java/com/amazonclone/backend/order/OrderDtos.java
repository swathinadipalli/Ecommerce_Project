package com.amazonclone.backend.order;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class OrderDtos {

    private OrderDtos() {
    }

    /** Payment is simulated: no money moves and no card number is stored. */
    public enum PaymentMethod {
        CARD,
        CASH_ON_DELIVERY
    }

    /**
     * Checkout body. The customer picks a saved address by id; card details are
     * accepted only to simulate the payment step and only the last four digits are kept.
     */
    public record CheckoutRequest(
            @NotNull(message = "Choose a delivery address") Long addressId,
            @NotNull(message = "Choose a payment method") PaymentMethod paymentMethod,
            @Pattern(regexp = "^$|^[0-9 ]{12,23}$", message = "Enter a valid card number") String cardNumber,
            @Pattern(regexp = "^$|^(0[1-9]|1[0-2])/[0-9]{2}$", message = "Use MM/YY") String cardExpiry,
            @Pattern(regexp = "^$|^[0-9]{3,4}$", message = "Enter a valid CVV") String cardCvv,
            @Size(max = 120) String cardName) {
    }

    public record StatusUpdateRequest(@NotNull OrderStatus status, @Size(max = 300) String note) {
    }

    public record ItemDto(Long productId, String title, String brand, String imageUrl,
                          BigDecimal unitPrice, int quantity, BigDecimal lineTotal) {
    }

    public record EventDto(OrderStatus status, String note, Instant createdAt) {
    }

    public record OrderSummaryDto(
            Long id, String orderNumber, OrderStatus status, BigDecimal total,
            int itemCount, int unitCount, String previewImage, String previewTitle,
            LocalDate estimatedDelivery, Instant createdAt) {

        public static OrderSummaryDto from(Order o) {
            OrderItem first = o.getItems().isEmpty() ? null : o.getItems().get(0);
            return new OrderSummaryDto(o.getId(), o.getOrderNumber(), o.getStatus(), o.getTotal(),
                    o.getItems().size(), o.totalUnits(),
                    first == null ? null : first.getImageUrl(),
                    first == null ? null : first.getProductTitle(),
                    o.getEstimatedDelivery(), o.getCreatedAt());
        }
    }

    public record OrderDto(
            Long id,
            String orderNumber,
            OrderStatus status,
            BigDecimal subtotal,
            BigDecimal shippingFee,
            BigDecimal tax,
            BigDecimal total,
            String customerName,
            String customerEmail,
            String fullName,
            String phone,
            String addressLine,
            String addressLine2,
            String city,
            String state,
            String postalCode,
            String country,
            String deliveryNote,
            String paymentMethod,
            String cardLast4,
            String cardBrand,
            boolean paid,
            boolean cancellable,
            LocalDate estimatedDelivery,
            Instant createdAt,
            List<ItemDto> items,
            List<EventDto> timeline) {

        public static OrderDto from(Order o) {
            List<ItemDto> items = o.getItems().stream()
                    .map(i -> new ItemDto(
                            i.getProduct() == null ? null : i.getProduct().getId(),
                            i.getProductTitle(), i.getProductBrand(), i.getImageUrl(),
                            i.getUnitPrice(), i.getQuantity(), i.lineTotal()))
                    .toList();
            List<EventDto> timeline = o.getEvents().stream()
                    .map(e -> new EventDto(e.getStatus(), e.getNote(), e.getCreatedAt()))
                    .toList();
            boolean cancellable = o.getStatus() == OrderStatus.PLACED || o.getStatus() == OrderStatus.PROCESSING;
            return new OrderDto(o.getId(), o.getOrderNumber(), o.getStatus(),
                    o.getSubtotal(), o.getShippingFee(), o.getTax(), o.getTotal(),
                    o.getUser().getName(), o.getUser().getEmail(),
                    o.getFullName(), o.getPhone(), o.getAddressLine(), o.getAddressLine2(),
                    o.getCity(), o.getState(), o.getPostalCode(), o.getCountry(), o.getDeliveryNote(),
                    o.getPaymentMethod(), o.getCardLast4(), o.getCardBrand(), o.isPaid(), cancellable,
                    o.getEstimatedDelivery(), o.getCreatedAt(), items, timeline);
        }
    }
}
