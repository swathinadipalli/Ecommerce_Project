package com.amazonclone.backend.config;

import com.amazonclone.backend.product.Product;
import com.amazonclone.backend.product.ProductRepository;
import com.amazonclone.backend.user.Role;
import com.amazonclone.backend.user.User;
import com.amazonclone.backend.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.util.List;

/** Creates the admin account and the starting catalogue on an empty database. */
@Configuration
public class DataSeeder {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    /**
     * One catalogue row. Images are filenames served from /uploads.
     * {@code rating} is only a target used when generating demo reviews; the rating the
     * shop displays is always recomputed from the reviews that actually exist.
     */
    private record Seed(String title, String brand, String category, String attribute, String badge,
                        String price, String oldPrice, double rating, int ratingCount, int stock,
                        String description, String... images) {
    }

    @Bean
    CommandLineRunner seed(ProductRepository products, UserRepository users, PasswordEncoder encoder,
                           DemoDataSeeder demoData,
                           @Value("${app.admin.email}") String adminEmail,
                           @Value("${app.admin.password}") String adminPassword) {
        return args -> {
            if (!users.existsByEmailIgnoreCase(adminEmail)) {
                User admin = new User();
                admin.setName("Store Admin");
                admin.setEmail(adminEmail.toLowerCase());
                admin.setPasswordHash(encoder.encode(adminPassword));
                admin.setRole(Role.ADMIN);
                users.save(admin);
                log.info("Created admin account {}", adminEmail);
            }
            boolean freshCatalogue = products.count() == 0;
            if (freshCatalogue) {
                CATALOGUE.forEach(s -> products.save(toProduct(s)));
                log.info("Seeded {} products", CATALOGUE.size());
            }
            // Customers, orders and reviews, so every rating shown is backed by a real review.
            if (freshCatalogue) {
                demoData.seed();
            }
        };
    }

    private Product toProduct(Seed s) {
        Product p = new Product();
        p.setTitle(s.title());
        p.setBrand(s.brand());
        p.setCategory(s.category());
        p.setAttribute(s.attribute());
        p.setBadge(s.badge());
        p.setPrice(new BigDecimal(s.price()));
        p.setOldPrice(s.oldPrice() == null ? null : new BigDecimal(s.oldPrice()));
        p.setDescription(s.description());
        p.setStock(s.stock());
        p.setAvgRating(s.rating());
        p.setRatingCount(0);
        for (String image : s.images()) {
            p.getImages().add("/uploads/" + image);
        }
        return p;
    }

    private static final List<Seed> CATALOGUE = List.of(
        // --- Mobiles ---
        new Seed("Apple iPhone 14 Pro", "Apple", "Mobiles", "256 GB, Deep Purple", "BESTSELLER",
                "1039.00", "1099.00", 4.6, 128, 24,
                "A 6.1-inch Super Retina XDR display with ProMotion, the Dynamic Island, a 48MP main camera and all-day battery life. Includes Crash Detection and the A16 Bionic chip.",
                "iphone-1.jpeg", "iphone2.jpeg", "iphone-3.jpeg", "iphone-4.jpeg", "iphone-5.jpg"),
        new Seed("Apple iPhone 15 Pro", "Apple", "Mobiles", "256 GB, Natural Titanium", "NEW",
                "1199.00", null, 4.7, 54, 15,
                "Forged in titanium with the A17 Pro chip, a customisable Action button and a 48MP main camera with a 5x telephoto lens.",
                "apple15pro.jpg"),
        new Seed("Fabric Deer Back Cover", "DEER", "Mobiles", "Shockproof, Blue", null,
                "12.99", "24.99", 4.1, 312, 180,
                "A slim fabric-backed case with a soft microfibre lining and raised camera edges. Precise cut-outs keep every button and port easy to reach.",
                "case1.webp", "case2.jpg", "case3.jpg", "case4.jpg", "case5.jpg"),

        // --- Electronics ---
        new Seed("ASUS VivoBook 15 Laptop", "ASUS", "Electronics", "Intel Core i5, 16GB RAM, 512GB SSD", null,
                "649.00", "799.00", 4.3, 86, 12,
                "A 15.6-inch Full HD laptop with a backlit keyboard, fingerprint reader and a 42Wh battery. Light enough to carry all day at 1.8 kg.",
                "asus-laptop.jpeg"),
        new Seed("PlayStation 5 Console", "Sony", "Electronics", "Disc Edition, 825GB SSD", "LIMITED",
                "499.00", null, 4.8, 942, 6,
                "Lightning-fast loading from a custom SSD, haptic feedback and adaptive triggers in the DualSense controller, and 4K gaming up to 120fps.",
                "ps.jpeg"),
        new Seed("Fire TV Stick Lite", "Amazon", "Electronics", "HD streaming, Alexa remote", "DEAL",
                "24.99", "39.99", 4.4, 2187, 220,
                "Stream in Full HD with a simple remote. Press and ask Alexa to find films, launch apps and check the weather.",
                "product_9.jpg"),
        new Seed("Apple iPad 10.9-inch", "Apple", "Electronics", "Wi-Fi, 64 GB, Blue", null,
                "449.00", "549.00", 4.7, 613, 18,
                "A 10.9-inch Liquid Retina display, the A14 Bionic chip and a landscape 12MP front camera that keeps you centred on video calls.",
                "product_11.jpg"),

        // --- Home ---
        new Seed("Jaipuri Cotton Double Bedsheet Set", "HomeStory", "Home", "Double, 2 pillow covers", "BESTSELLER",
                "28.50", "49.00", 4.4, 1286, 64,
                "A 100% cotton double bedsheet with traditional block-printed motifs, supplied with two matching pillow covers. Machine washable and colour-fast.",
                "bed1.avif", "bed2.avif", "bed3.avif", "bed4.avif", "bed5.avif"),
        new Seed("Crystal Table Lamp", "LuxeLiving", "Home", "E27, warm white", null,
                "46.00", "72.00", 4.2, 198, 30,
                "A decorative bedside lamp with a crystal-studded metal base and a fabric drum shade. Takes any standard E27 bulb and has an inline switch.",
                "light1.avif", "light2.avif", "light4.avif", "light5.avif", "light.avif"),
        new Seed("Microfibre Pillow, Pack of 2", "SleepWell", "Home", "Medium loft, 17x27 in", null,
                "21.99", "34.99", 4.0, 742, 95,
                "Two medium-loft pillows filled with siliconised microfibre that springs back overnight. The cotton shell is removable and machine washable.",
                "pillow1.avif", "pillow2.avif", "pillow3.avif", "pillow4.avif", "pillow5.avif"),
        new Seed("De'Longhi Nescafe Dolce Gusto", "De'Longhi", "Home", "Capsule coffee machine", "DEAL",
                "34.99", "79.99", 4.1, 405, 22,
                "A compact capsule machine with 15-bar pressure for espresso, lungo and milk drinks. The water tank lifts out for easy refilling.",
                "product_12.jpg"),
        new Seed("Mixer Grinder 750W", "Prestige", "Home", "3 stainless steel jars", null,
                "58.00", "89.00", 4.2, 331, 26,
                "A 750-watt motor with three jars for wet grinding, dry spices and chutney. Overload protection cuts the motor if it is pushed too hard.",
                "grinder.jpeg"),

        // --- Fashion ---
        new Seed("Men's Linen Blend Trousers", "Urban Thread", "Fashion", "Slim fit, Sky Blue", null,
                "32.00", "55.00", 4.1, 268, 70,
                "Breathable linen-cotton trousers with a clean slim leg, side pockets and a button-and-hook closure. Easy to dress up or down.",
                "pant-1.webp", "pant-2.avif", "pant-3.avif", "pant-4.webp", "pant-5.avif"),
        new Seed("Men's Casual Cotton Shirt", "Urban Thread", "Fashion", "Regular fit, long sleeve", null,
                "26.50", "42.00", 4.0, 512, 88,
                "A soft pure-cotton shirt with a classic collar and a chest pocket. Pre-shrunk, so it keeps its shape after washing.",
                "shirt-1.webp", "shirt-2.webp", "shirt-3.webp", "shirt-4.webp", "shirt-5.webp"),
        new Seed("Men's Oxford Shirt", "Northfield", "Fashion", "Button-down collar", "NEW",
                "38.00", null, 4.3, 143, 54,
                "A mid-weight oxford weave with a button-down collar and a single-button barrel cuff. Finished with mother-of-pearl style buttons.",
                "newshirt-1.avif", "newshirt-2.avif", "new-shitrt-3.avif", "new-shit-4.avif", "newshirt-5.avif"),
        new Seed("Men's Running Shoes", "Stride", "Fashion", "Black / Orange", "DEAL",
                "44.99", "79.99", 4.2, 876, 42,
                "A knit upper with a padded collar over a chunky EVA midsole. The rubber outsole is siped for grip on wet pavements.",
                "s1.jpg", "s2.jpg", "s3.jpg", "s4.jpg", "s5.jpg"),
        new Seed("Puma Flex Renew Sneakers", "Puma", "Fashion", "Black / Lavender", "BESTSELLER",
                "49.00", "65.00", 4.5, 1431, 58,
                "A lightweight mesh trainer with a SoftFoam+ sockliner for step-in comfort and a flexible outsole built for everyday wear.",
                "shooe1.jpg", "shooe2.jpg", "shooe3.jpg", "shooe4.jpg", "shoeed5.jpg"),
        new Seed("Bata Formal Derby Shoes", "Bata", "Fashion", "Black leather", null,
                "54.00", "72.00", 4.1, 389, 36,
                "Classic lace-up derby shoes in polished leather with a cushioned insole and a lightweight resin sole for all-day office wear.",
                "f1.jpg"),
        new Seed("Cotton Crew Neck T-Shirt", "Urban Thread", "Fashion", "Regular fit", null,
                "14.99", "24.99", 4.0, 921, 140,
                "A everyday crew neck in combed cotton jersey with ribbed trims and shoulder taping that stops the neckline stretching.",
                "tshirt.jpg"),
        new Seed("BOSS Men's Prime Shirt", "BOSS", "Fashion", "Slim fit", null,
                "42.95", "59.00", 4.4, 207, 20,
                "A tailored slim-fit shirt in fine cotton poplin with a cutaway collar. Cut longer in the body so it stays tucked.",
                "product_10.jpg"),

        // --- Beauty & grocery ---
        new Seed("MUJI Spiral Cotton Buds, 200 Pack", "MUJI", "Beauty", "Black, 200 pieces", null,
                "6.50", null, 4.6, 1104, 210,
                "Spiral-tipped cotton buds that pick up more with less pressure. Supplied in a resealable tub that keeps the rest clean.",
                "cotton1.avif", "cotton2.avif", "cotton3.avif"),
        new Seed("4700BC Gourmet Popcorn Tin", "4700BC", "Grocery", "Festive Edition, 250g", "LIMITED",
                "18.00", "26.00", 4.3, 587, 48,
                "Hand-crafted caramel popcorn in a keepsake festive tin. Made in small batches with no artificial colours or preservatives.",
                "c1.webp", "c2.jpg", "c3.jpg", "c4.jpg", "c5.jpg", "d2.jpg", "d3.jpg"),

        // --- Books ---
        new Seed("No Plan B", "Lee Child", "Books", "Paperback, 400 pages", "BESTSELLER",
                "11.00", "22.00", 4.5, 2409, 90,
                "Jack Reacher watches a woman step in front of a bus. The police call it suicide; Reacher saw someone push her. The 27th Reacher thriller.",
                "product_0.jpg"),
        new Seed("Guinness World Records 2023", "Guinness World Records", "Books", "Hardcover", null,
                "8.50", "22.00", 4.4, 1876, 75,
                "Thousands of new records, bigger photography and a fold-out gatefold section. The annual edition children keep coming back to.",
                "product_1.jpg"),
        new Seed("One: Simple One-Pan Wonders", "Jamie Oliver", "Books", "Hardcover, 320 pages", null,
                "13.00", "23.00", 4.6, 1342, 55,
                "One hundred and twenty recipes that need one pan, one tray or one pot, with a short ingredient list and less to wash up afterwards.",
                "product_2.jpg"),
        new Seed("The Bullet That Missed", "Richard Osman", "Books", "Paperback", null,
                "10.00", "20.00", 4.6, 3211, 100,
                "The third Thursday Murder Club mystery. An unsolved killing, a local news legend and four pensioners who will not let it go.",
                "product_3.jpg"),
        new Seed("Interesting Facts For Curious Minds", "Jordan Moore", "Books", "Paperback", null,
                "10.90", "13.99", 4.0, 884, 110,
                "Fifteen hundred short, surprising facts arranged by theme, written to be dipped into rather than read cover to cover.",
                "product_4.jpg"),
        new Seed("It Starts with Us", "Colleen Hoover", "Books", "Paperback", "BESTSELLER",
                "7.00", "14.99", 4.5, 5290, 120,
                "The sequel to It Ends with Us. Lily and Atlas begin again, told from both their points of view.",
                "product_5.jpg"),
        new Seed("SPACEBOY", "David Walliams", "Books", "Hardcover", null,
                "7.00", "14.99", 4.2, 673, 85,
                "Ruth dreams of the stars from a Kansas farm in 1960. Then something falls from the sky, and her life changes completely.",
                "product_6.jpg"),
        new Seed("Lessons in Chemistry", "Bonnie Garmus", "Books", "Paperback", "BESTSELLER",
                "8.00", "16.99", 4.6, 4418, 130,
                "Elizabeth Zott is a chemist in 1960s California who ends up hosting a cookery show, and teaching a nation rather more than recipes.",
                "product_7.jpg"),
        new Seed("2023 Guide to the Night Sky", "Storm Dunlop", "Books", "Paperback", null,
                "4.79", "6.99", 4.3, 512, 140,
                "A month-by-month guide to what is visible from Britain and Ireland, with clear star charts and notes on meteor showers and eclipses.",
                "product_8.jpg")
    );
}
