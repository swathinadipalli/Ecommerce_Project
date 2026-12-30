package com.amazonclone.backend.notify;

import com.amazonclone.backend.order.Order;
import com.amazonclone.backend.order.OrderItem;
import com.amazonclone.backend.user.User;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

/**
 * Sends transactional email. If no SMTP server is configured the message is logged
 * instead, so local development works without credentials and nothing silently fails.
 */
@Service
public class MailService {

    private static final Logger log = LoggerFactory.getLogger(MailService.class);

    private final ObjectProvider<JavaMailSender> mailSender;
    private final boolean enabled;
    private final String from;
    private final String storeName;

    public MailService(ObjectProvider<JavaMailSender> mailSender,
                       @Value("${app.mail.enabled:false}") boolean enabled,
                       @Value("${app.mail.from:no-reply@shophub.local}") String from,
                       @Value("${app.store.name:ShopHub}") String storeName) {
        this.mailSender = mailSender;
        this.enabled = enabled;
        this.from = from;
        this.storeName = storeName;
    }

    @Async
    public void sendWelcome(User user) {
        send(user.getEmail(), "Welcome to " + storeName,
                "Hi " + user.getName() + ",\n\n"
                        + "Thanks for creating an account at " + storeName + ".\n"
                        + "You can now track orders, save addresses and keep a wishlist.\n\n"
                        + "— The " + storeName + " team");
    }

    @Async
    public void sendOrderConfirmation(Order order) {
        StringBuilder body = new StringBuilder();
        body.append("Hi ").append(order.getUser().getName()).append(",\n\n")
                .append("Thanks for your order. We have received it and will let you know when it ships.\n\n")
                .append("Order ").append(order.getOrderNumber()).append("\n")
                .append("Placed on ").append(order.getCreatedAt()).append("\n\n");
        for (OrderItem item : order.getItems()) {
            body.append("  ").append(item.getQuantity()).append(" x ")
                    .append(item.getProductTitle())
                    .append("   ").append(item.lineTotal()).append("\n");
        }
        body.append("\nSubtotal: ").append(order.getSubtotal())
                .append("\nDelivery: ").append(order.getShippingFee())
                .append("\nTax: ").append(order.getTax())
                .append("\nTotal: ").append(order.getTotal())
                .append("\n\nDelivering to:\n")
                .append(order.getFullName()).append("\n")
                .append(order.getAddressLine()).append("\n")
                .append(order.getCity()).append(", ").append(order.getState()).append(" ")
                .append(order.getPostalCode()).append("\n")
                .append(order.getCountry()).append("\n\n")
                .append("Estimated delivery: ").append(order.getEstimatedDelivery()).append("\n\n")
                .append("— The ").append(storeName).append(" team");
        send(order.getUser().getEmail(), storeName + " order " + order.getOrderNumber(), body.toString());
    }

    @Async
    public void sendStatusUpdate(Order order, String note) {
        send(order.getUser().getEmail(),
                "Update on order " + order.getOrderNumber(),
                "Hi " + order.getUser().getName() + ",\n\n"
                        + "Your order " + order.getOrderNumber() + " is now "
                        + order.getStatus().name().toLowerCase().replace('_', ' ') + ".\n"
                        + note + "\n\n— The " + storeName + " team");
    }

    private void send(String to, String subject, String text) {
        JavaMailSender sender = mailSender.getIfAvailable();
        if (!enabled || sender == null) {
            log.info("Email not sent (mail disabled). To: {} | Subject: {}", to, subject);
            return;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(from);
            message.setTo(to);
            message.setSubject(subject);
            message.setText(text);
            sender.send(message);
            log.info("Sent \"{}\" to {}", subject, to);
        } catch (Exception ex) {
            // A failed notification must never fail the customer's order.
            log.warn("Could not send \"{}\" to {}: {}", subject, to, ex.getMessage());
        }
    }
}
