package com.amazonclone.backend.pricing;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * One place that decides what an order costs, so the cart, the checkout summary
 * and the stored invoice can never disagree.
 */
@Component
public class Pricing {

    private final BigDecimal freeShippingThreshold;
    private final BigDecimal shippingFee;
    private final BigDecimal taxRate;

    public Pricing(@Value("${app.pricing.free-shipping-threshold:50.00}") BigDecimal freeShippingThreshold,
                   @Value("${app.pricing.shipping-fee:4.99}") BigDecimal shippingFee,
                   @Value("${app.pricing.tax-rate:0.08}") BigDecimal taxRate) {
        this.freeShippingThreshold = freeShippingThreshold;
        this.shippingFee = shippingFee;
        this.taxRate = taxRate;
    }

    public BigDecimal shippingFor(BigDecimal subtotal) {
        if (subtotal.signum() <= 0) return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        return subtotal.compareTo(freeShippingThreshold) >= 0
                ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                : shippingFee.setScale(2, RoundingMode.HALF_UP);
    }

    public BigDecimal taxFor(BigDecimal subtotal) {
        return subtotal.multiply(taxRate).setScale(2, RoundingMode.HALF_UP);
    }

    public BigDecimal freeShippingThreshold() {
        return freeShippingThreshold;
    }

    /** How much more the customer must spend to qualify for free delivery; zero when they already do. */
    public BigDecimal amountToFreeShipping(BigDecimal subtotal) {
        BigDecimal remaining = freeShippingThreshold.subtract(subtotal);
        return remaining.signum() > 0 ? remaining.setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    }

    public Totals totals(BigDecimal subtotal) {
        BigDecimal sub = subtotal.setScale(2, RoundingMode.HALF_UP);
        BigDecimal shipping = shippingFor(sub);
        BigDecimal tax = taxFor(sub);
        return new Totals(sub, shipping, tax, sub.add(shipping).add(tax));
    }

    public record Totals(BigDecimal subtotal, BigDecimal shippingFee, BigDecimal tax, BigDecimal total) {
    }
}
