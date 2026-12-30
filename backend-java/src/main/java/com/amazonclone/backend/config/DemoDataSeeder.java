package com.amazonclone.backend.config;

import com.amazonclone.backend.address.Address;
import com.amazonclone.backend.address.AddressRepository;
import com.amazonclone.backend.order.Order;
import com.amazonclone.backend.order.OrderEvent;
import com.amazonclone.backend.order.OrderItem;
import com.amazonclone.backend.order.OrderRepository;
import com.amazonclone.backend.order.OrderStatus;
import com.amazonclone.backend.pricing.Pricing;
import com.amazonclone.backend.product.Product;
import com.amazonclone.backend.product.ProductRepository;
import com.amazonclone.backend.review.Review;
import com.amazonclone.backend.review.ReviewRepository;
import com.amazonclone.backend.user.User;
import com.amazonclone.backend.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

/**
 * Gives a fresh install a believable history: real customers, real delivered orders and
 * real reviews written by the people who placed them.
 *
 * Every number the shop displays is therefore derived from rows in the database — a
 * product's average rating and review count are computed from its reviews, and the
 * "verified purchase" badge means that customer genuinely ordered the item. Nothing is
 * faked, so the star breakdown on a product page always adds up to the rating count.
 */
@Service
public class DemoDataSeeder {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);

    private static final String DEMO_PASSWORD = "password1";

    private record Person(String name, String email, String city, String county, String postcode, String street) {
    }

    private static final List<Person> PEOPLE = List.of(
        new Person("Maya Richardson", "maya.richardson@example.com", "Manchester", "Greater Manchester", "M1 4BT", "18 Granby Row"),
        new Person("Tom Whitfield", "tom.whitfield@example.com", "Bristol", "Avon", "BS1 5TR", "7 Corn Street"),
        new Person("Priya Nair", "priya.nair@example.com", "Leeds", "West Yorkshire", "LS1 6DT", "42 Park Row"),
        new Person("Daniel Okafor", "daniel.okafor@example.com", "Birmingham", "West Midlands", "B2 4QA", "15 Colmore Row"),
        new Person("Sofia Almeida", "sofia.almeida@example.com", "Glasgow", "Lanarkshire", "G1 3SL", "9 Ingram Street"),
        new Person("Jack Thornton", "jack.thornton@example.com", "Newcastle", "Tyne and Wear", "NE1 7RU", "23 Grey Street"),
        new Person("Hannah Weiss", "hannah.weiss@example.com", "Cardiff", "South Glamorgan", "CF10 1BS", "5 St Mary Street"),
        new Person("Omar Haddad", "omar.haddad@example.com", "Liverpool", "Merseyside", "L1 4JA", "31 Bold Street"),
        new Person("Grace Lin", "grace.lin@example.com", "Sheffield", "South Yorkshire", "S1 2HE", "12 Division Street"),
        new Person("Ben Carter", "ben.carter@example.com", "Nottingham", "Nottinghamshire", "NG1 2DN", "28 Hockley"),
        new Person("Aisha Khan", "aisha.khan@example.com", "Leicester", "Leicestershire", "LE1 5WW", "14 Granby Street"),
        new Person("Rory Macleod", "rory.macleod@example.com", "Edinburgh", "Midlothian", "EH1 1TH", "3 Cockburn Street"),
        new Person("Elena Petrova", "elena.petrova@example.com", "Oxford", "Oxfordshire", "OX1 3HF", "21 Cornmarket"),
        new Person("Marcus Boateng", "marcus.boateng@example.com", "Southampton", "Hampshire", "SO14 7DX", "8 Above Bar Street"),
        new Person("Nina Patel", "nina.patel@example.com", "Coventry", "West Midlands", "CV1 1GF", "17 Hertford Street"),
        new Person("Callum Reid", "callum.reid@example.com", "Aberdeen", "Aberdeenshire", "AB10 1BA", "11 Union Street"),
        new Person("Lucia Moreau", "lucia.moreau@example.com", "Brighton", "East Sussex", "BN1 1UB", "26 North Street"),
        new Person("Ethan Brooks", "ethan.brooks@example.com", "York", "North Yorkshire", "YO1 8QG", "6 Stonegate"),
        new Person("Fatima Sow", "fatima.sow@example.com", "Plymouth", "Devon", "PL1 1RW", "33 Royal Parade"),
        new Person("Jonas Berg", "jonas.berg@example.com", "Norwich", "Norfolk", "NR2 1NQ", "9 London Street"),
        new Person("Amara Nwosu", "amara.nwosu@example.com", "Reading", "Berkshire", "RG1 2EH", "19 Friar Street"),
        new Person("Will Harper", "will.harper@example.com", "Derby", "Derbyshire", "DE1 2AF", "4 Sadler Gate"),
        new Person("Ingrid Hansen", "ingrid.hansen@example.com", "Bath", "Somerset", "BA1 1EB", "12 Milsom Street")
    );

    /** Review text pools, chosen by rating so the words match the stars. */
    private static final String[][] COMMENTS = {
        {}, // index 0 unused
        {"Not what I expected at all. It arrived damaged and I have asked to send it back.",
         "Disappointing. It does not match the description and feels poorly made."},
        {"It works, but only just. I would spend a bit more next time.",
         "Arrived late and the quality is below what the photos suggest."},
        {"Does the job. Nothing special, but reasonable for the money.",
         "Fine overall. A couple of small niggles but I am keeping it.",
         "Decent quality, though delivery took longer than the estimate."},
        {"Really pleased with this. Good quality and it arrived on time.",
         "Very good for the price. Only reason it is not five stars is the packaging.",
         "Exactly as described and well made. Would buy from here again.",
         "Solid choice. It has held up well over a few weeks of use."},
        {"Excellent. Better than I hoped for and it arrived a day early.",
         "Superb quality, well packaged, and worth every penny.",
         "Could not be happier with this purchase. Highly recommended.",
         "Brilliant. Second one I have bought and the quality is consistent."}
    };

    private static final String[][] TITLES = {
        {},
        {"Would not buy again", "Sent it back"},
        {"Underwhelming", "Not quite right"},
        {"Does the job", "Reasonable", "Fine for the price"},
        {"Very good", "Happy with it", "Recommended", "Great value"},
        {"Excellent", "Exactly what I wanted", "Outstanding", "Buy it"}
    };

    private final UserRepository users;
    private final AddressRepository addresses;
    private final ProductRepository products;
    private final OrderRepository orders;
    private final ReviewRepository reviews;
    private final PasswordEncoder encoder;
    private final Pricing pricing;

    public DemoDataSeeder(UserRepository users, AddressRepository addresses, ProductRepository products,
                          OrderRepository orders, ReviewRepository reviews, PasswordEncoder encoder,
                          Pricing pricing) {
        this.users = users;
        this.addresses = addresses;
        this.products = products;
        this.orders = orders;
        this.reviews = reviews;
        this.encoder = encoder;
        this.pricing = pricing;
    }

    @Transactional
    public void seed() {
        List<Product> catalogue = products.findAll();
        if (catalogue.isEmpty()) return;

        // Fixed seed so every install produces the same, reproducible shop.
        Random random = new Random(20260420L);

        List<User> customers = new ArrayList<>();
        for (Person person : PEOPLE) {
            if (users.existsByEmailIgnoreCase(person.email())) continue;
            User user = new User();
            user.setName(person.name());
            user.setEmail(person.email());
            user.setPasswordHash(encoder.encode(DEMO_PASSWORD));
            user.setPhone("07700 9000" + (customers.size() + 10));
            users.save(user);
            customers.add(user);

            Address address = new Address();
            address.setUser(user);
            address.setFullName(person.name());
            address.setPhone(user.getPhone());
            address.setLine1(person.street());
            address.setCity(person.city());
            address.setState(person.county());
            address.setPostalCode(person.postcode());
            address.setCountry("United Kingdom");
            address.setType(Address.AddressType.HOME);
            address.setDefaultAddress(true);
            addresses.save(address);
        }
        if (customers.isEmpty()) return;

        int orderCount = 0;
        int reviewCount = 0;

        for (int i = 0; i < customers.size(); i++) {
            User customer = customers.get(i);
            Address address = addresses.findByUserIdAndDefaultAddressTrue(customer.getId()).orElse(null);
            if (address == null) continue;

            // Each customer has bought two or three things over the past few months.
            int lines = 2 + random.nextInt(2);
            List<Product> bought = new ArrayList<>();
            for (int l = 0; l < lines; l++) {
                Product candidate = catalogue.get(random.nextInt(catalogue.size()));
                if (!bought.contains(candidate) && candidate.getStock() > 2) bought.add(candidate);
            }
            if (bought.isEmpty()) continue;

            int daysAgo = 7 + random.nextInt(90);
            Order order = buildOrder(customer, address, bought, daysAgo, random);
            // Flush straight away so the row gets its id and real order number before the
            // next order is written; the placeholder is unique-indexed and would collide.
            orders.saveAndFlush(order);
            order.setOrderNumber("ORD-" + LocalDate.now().getYear() + "-" + String.format("%06d", order.getId()));
            orders.saveAndFlush(order);
            orderCount++;

            // Most buyers leave a review; those reviews are verified purchases.
            for (Product product : bought) {
                if (random.nextInt(100) < 70) {
                    reviews.save(buildReview(product, customer, ratingFor(product, random), true,
                            daysAgo - 2, random));
                    reviewCount++;
                }
            }
        }

        // Top the catalogue up with reviews from people who did not buy here, so most
        // products have a spread of opinions and the verified badge still means something.
        for (Product product : catalogue) {
            int target = 4 + random.nextInt(11);
            int have = (int) reviews.countByProductId(product.getId());
            List<User> pool = new ArrayList<>(customers);
            java.util.Collections.shuffle(pool, random);
            for (User reviewer : pool) {
                if (have >= target) break;
                if (reviews.findByProductIdAndUserId(product.getId(), reviewer.getId()).isPresent()) continue;
                reviews.save(buildReview(product, reviewer, ratingFor(product, random), false,
                        3 + random.nextInt(120), random));
                reviewCount++;
                have++;
            }
        }

        reviews.flush();
        recalculateRatings(catalogue);

        log.info("Seeded {} demo customers, {} orders and {} reviews",
                customers.size(), orderCount, reviewCount);
    }

    /** Ratings cluster around the product's intended quality but still vary. */
    private int ratingFor(Product product, Random random) {
        double base = product.getAvgRating() > 0 ? product.getAvgRating() : 4.2;
        int rating = (int) Math.round(base + (random.nextDouble() * 1.6 - 0.8));
        return Math.max(1, Math.min(5, rating));
    }

    private Review buildReview(Product product, User user, int rating, boolean verified,
                               int daysAgo, Random random) {
        Review review = new Review();
        review.setProduct(product);
        review.setUser(user);
        review.setRating(rating);
        review.setTitle(pick(TITLES[rating], random));
        review.setComment(pick(COMMENTS[rating], random));
        review.setVerifiedPurchase(verified);
        review.setCreatedAt(Instant.now().minus(Math.max(1, daysAgo), ChronoUnit.DAYS));
        return review;
    }

    private Order buildOrder(User customer, Address address, List<Product> items, int daysAgo, Random random) {
        Order order = new Order();
        order.setOrderNumber("PENDING");
        order.setUser(customer);
        order.setFullName(address.getFullName());
        order.setPhone(address.getPhone());
        order.setAddressLine(address.getLine1());
        order.setCity(address.getCity());
        order.setState(address.getState());
        order.setPostalCode(address.getPostalCode());
        order.setCountry(address.getCountry());

        boolean card = random.nextInt(100) < 75;
        order.setPaymentMethod(card ? "CARD" : "CASH_ON_DELIVERY");
        if (card) {
            order.setCardLast4(String.format("%04d", random.nextInt(10000)));
            order.setCardBrand(random.nextInt(2) == 0 ? "Visa" : "Mastercard");
        }
        order.setPaid(true);
        order.setStatus(OrderStatus.DELIVERED);

        Instant placedAt = Instant.now().minus(daysAgo, ChronoUnit.DAYS);
        order.setCreatedAt(placedAt);
        order.setEstimatedDelivery(LocalDate.now().minusDays(Math.max(1, daysAgo - 3)));

        BigDecimal subtotal = BigDecimal.ZERO;
        for (Product product : items) {
            int quantity = 1 + random.nextInt(2);
            OrderItem line = new OrderItem();
            line.setOrder(order);
            line.setProduct(product);
            line.setProductTitle(product.getTitle());
            line.setProductBrand(product.getBrand());
            line.setImageUrl(product.primaryImage());
            line.setUnitPrice(product.getPrice());
            line.setQuantity(quantity);
            order.getItems().add(line);
            subtotal = subtotal.add(product.getPrice().multiply(BigDecimal.valueOf(quantity)));

            product.setStock(Math.max(0, product.getStock() - quantity));
        }

        Pricing.Totals totals = pricing.totals(subtotal);
        order.setSubtotal(totals.subtotal());
        order.setShippingFee(totals.shippingFee());
        order.setTax(totals.tax());
        order.setTotal(totals.total());

        // A complete timeline, so the tracking page on a past order looks like a real one.
        OrderStatus[] flow = {OrderStatus.PLACED, OrderStatus.PROCESSING, OrderStatus.SHIPPED,
                OrderStatus.OUT_FOR_DELIVERY, OrderStatus.DELIVERED};
        String[] notes = {"Order placed", "We are preparing your order", "Your order has been dispatched",
                "Out for delivery", "Delivered"};
        for (int s = 0; s < flow.length; s++) {
            OrderEvent event = new OrderEvent(order, flow[s], notes[s]);
            event.setCreatedAt(placedAt.plus(s * 18L, ChronoUnit.HOURS));
            order.getEvents().add(event);
        }
        return order;
    }

    /** Ratings shown in the shop are always computed from the review rows themselves. */
    private void recalculateRatings(List<Product> catalogue) {
        for (Product product : catalogue) {
            long count = reviews.countByProductId(product.getId());
            double average = count == 0 ? 0 : reviews.averageRating(product.getId());
            product.setRatingCount((int) count);
            product.setAvgRating(Math.round(average * 10.0) / 10.0);
            products.save(product);
        }
    }

    private String pick(String[] pool, Random random) {
        return pool.length == 0 ? null : pool[random.nextInt(pool.length)];
    }
}
