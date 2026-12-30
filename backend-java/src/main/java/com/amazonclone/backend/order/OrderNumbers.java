package com.amazonclone.backend.order;

import java.time.Year;

/** Builds the customer-facing order reference. */
final class OrderNumbers {

    private OrderNumbers() {
    }

    static String forId(long id) {
        return "ORD-" + Year.now().getValue() + "-" + String.format("%06d", id);
    }
}
