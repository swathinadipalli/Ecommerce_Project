package com.amazonclone.backend.pricing;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * The money rules are the part a customer is most likely to notice getting wrong,
 * so they are pinned down here: free delivery over $50, otherwise $4.99, plus 8% tax.
 */
class PricingTest {

    private final Pricing pricing = new Pricing(
            new BigDecimal("50.00"), new BigDecimal("4.99"), new BigDecimal("0.08"));

    @Test
    void chargesDeliveryBelowTheThreshold() {
        assertEquals(new BigDecimal("4.99"), pricing.shippingFor(new BigDecimal("49.99")));
    }

    @Test
    void deliveryIsFreeAtExactlyTheThreshold() {
        assertEquals(0, pricing.shippingFor(new BigDecimal("50.00")).compareTo(BigDecimal.ZERO));
    }

    @Test
    void deliveryIsFreeAboveTheThreshold() {
        assertEquals(0, pricing.shippingFor(new BigDecimal("120.00")).compareTo(BigDecimal.ZERO));
    }

    @Test
    void anEmptyBasketIsNeverChargedDelivery() {
        assertEquals(0, pricing.shippingFor(BigDecimal.ZERO).compareTo(BigDecimal.ZERO));
    }

    @Test
    void taxRoundsToTheNearestPenny() {
        // 10.99 * 0.08 = 0.8792 -> 0.88
        assertEquals(new BigDecimal("0.88"), pricing.taxFor(new BigDecimal("10.99")));
    }

    @Test
    void totalIsSubtotalPlusDeliveryPlusTax() {
        Pricing.Totals t = pricing.totals(new BigDecimal("20.00"));
        assertEquals(new BigDecimal("20.00"), t.subtotal());
        assertEquals(new BigDecimal("4.99"), t.shippingFee());
        assertEquals(new BigDecimal("1.60"), t.tax());
        assertEquals(new BigDecimal("26.59"), t.total());
    }

    @Test
    void reportsHowMuchMoreIsNeededForFreeDelivery() {
        assertEquals(new BigDecimal("12.50"), pricing.amountToFreeShipping(new BigDecimal("37.50")));
    }

    @Test
    void reportsZeroWhenFreeDeliveryIsAlreadyEarned() {
        assertEquals(0, pricing.amountToFreeShipping(new BigDecimal("80.00")).compareTo(BigDecimal.ZERO));
    }
}
