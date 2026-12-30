# ShopHub — Java backend

Spring Boot 4 (Java 21+), Spring Security with JWT, Spring Data JPA, PostgreSQL.

## Requirements

- Java 21 or newer
- PostgreSQL 14+ (only to run the app; the tests use in-memory H2)

## Database

```bash
createuser -P amazon          # password: amazon, or set DB_PASSWORD
createdb -O amazon amazonclone
```

## Run

```bash
./mvnw spring-boot:run        # http://localhost:8080
./mvnw test                   # no database needed
```

On first start against an empty database the app creates the admin account and a
31-product catalogue with real photographs served from `uploads/`.

**Default admin:** `admin@amazonclone.local` / `admin12345` — change it before deploying.

### Configuration

Every setting has a working default; override with environment variables.

| Variable | Default | Purpose |
|---|---|---|
| `DB_URL`, `DB_USER`, `DB_PASSWORD` | local `amazonclone` | Database connection |
| `JWT_SECRET` | dev value | Token signing key — **must** be 32+ chars in production |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed frontend origin |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | see above | Admin account seeded on first start |
| `UPLOAD_DIR` | `./uploads` | Where uploaded images are written |
| `FREE_SHIPPING_OVER`, `SHIPPING_FEE`, `TAX_RATE` | `50.00`, `4.99`, `0.08` | Pricing rules |
| `MAIL_ENABLED`, `MAIL_HOST`, `MAIL_PORT` | `false` | Transactional email; when off, messages are logged |
| `PORT` | `8080` | HTTP port |

## Design notes

- **Money is computed on the server only.** `Pricing` is the single source of truth for
  delivery, tax and totals, so the cart, the checkout summary and the stored invoice
  cannot disagree. The client never submits a price.
- **Card numbers are never stored.** Checkout accepts card details to simulate payment and
  persists only the last four digits and the network, which is what a receipt shows. The
  CVV and full PAN are discarded.
- **Passwords are hashed with bcrypt.**
- **Order status is a state machine.** Only legal transitions are accepted
  (`PLACED → PROCESSING → SHIPPED → OUT_FOR_DELIVERY → DELIVERED`, with cancellation allowed
  before dispatch). Cancelling returns stock to inventory.
- **Stock is reserved at checkout** and validated again, so an order can never oversell.
- **Reviews are one per customer per product**, editable and deletable by their author, and
  flagged `verifiedPurchase` when that customer actually bought the item.

## API

Send the token as `Authorization: Bearer <token>`.

### Public

| Method | Path | Notes |
|---|---|---|
| POST | `/api/auth/register` | Returns JWT; sends a welcome email |
| POST | `/api/auth/login` | Returns JWT |
| GET | `/api/products` | `q, category, brand, minPrice, maxPrice, minRating, inStock, deals, sort, page, size` |
| GET | `/api/products/categories` | Distinct categories |
| GET | `/api/products/brands` | Optional `?category=` |
| GET | `/api/products/{id}` | Includes the image gallery |
| GET | `/api/products/{id}/related` | Same category, best rated first |
| GET | `/api/products/{id}/reviews` | Average, star breakdown and the reviews |
| GET | `/uploads/**` | Uploaded images |

`sort` accepts `featured`, `rating`, `popular`, `newest`, `price_asc`, `price_desc`.

### Signed in

| Method | Path | Notes |
|---|---|---|
| GET | `/api/auth/me` | Current user |
| PUT | `/api/profile` | Name, phone, avatar |
| PUT | `/api/profile/password` | Requires the current password |
| GET POST PUT PATCH DELETE | `/api/addresses[/{id}[/default]]` | Address book; exactly one default |
| GET | `/api/cart` | Items, saved items and the full money breakdown |
| POST PATCH DELETE | `/api/cart[/{productId}]` | Add, set quantity (0 removes), remove |
| POST | `/api/cart/{productId}/save-for-later` | Move a line out of the basket |
| POST | `/api/cart/saved/{productId}/move-to-cart` | Move it back |
| DELETE | `/api/cart/saved/{productId}` | Delete a saved item |
| GET POST DELETE | `/api/wishlist[/{productId}]` | Wishlist |
| POST | `/api/orders` | Checkout: `addressId`, `paymentMethod`, optional card fields |
| GET | `/api/orders`, `/api/orders/{id}` | History and tracking |
| POST | `/api/orders/{id}/cancel` | Allowed before dispatch; restores stock |
| POST PUT DELETE | `/api/products/{id}/reviews` | One review per customer |
| POST | `/api/uploads` | Multipart image upload, max 5 MB |

### Admin only

| Method | Path | Notes |
|---|---|---|
| GET | `/api/admin/stats` | Revenue, counts, low stock, orders by status |
| GET | `/api/admin/orders` | Every order |
| PATCH | `/api/admin/orders/{id}/status` | Status plus a note shown to the customer |
| POST PUT DELETE | `/api/admin/products[/{id}]` | Catalogue management |
| GET | `/api/admin/users` | Customers with their order counts |
| PATCH | `/api/admin/users/{id}/role` | Promote or demote; the last admin cannot be removed |

## Scripts

```bash
scripts/reset_and_run.sh      # drop the database, recreate, restart the app
python3 scripts/smoke_test.py # 87 end-to-end API checks against a running server
```

`smoke_test.py` expects a freshly reset database because it asserts on exact stock levels.
