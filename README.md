# ShopHub

An e-commerce storefront with a **Spring Boot 4 / PostgreSQL** backend and a **React 18 / Vite**
frontend. It was converted from an earlier MERN version, which is still in this repository
untouched under `Backend/` and `Frontend/`.

```
backend-java/     Spring Boot API, PostgreSQL, JWT auth          → :8080
frontend-react/   React storefront and admin dashboard           → :5173
Backend/          original Node/Express app (kept for reference)
Frontend/         original React app (kept for reference)
```

## Running it

You need Java 21+, Node 18+ and PostgreSQL.

```bash
# 1. Database
createuser -P amazon            # password: amazon
createdb -O amazon amazonclone

# 2. API  (terminal 1)
cd backend-java && ./mvnw spring-boot:run

# 3. Storefront  (terminal 2)
cd frontend-react && npm install && npm run dev
```

Then open <http://localhost:5173>.

Sign in as the admin with **admin@amazonclone.local / admin12345** to reach the dashboard at
`/admin`, or register a normal account to shop. On first run the backend seeds 31 products
with real photographs.

## What it does

**Shopping** — search with live suggestions; filter by category, brand, price, rating,
availability and offers; sort six ways; paginated results. Product pages have an image
gallery, stock levels, a delivery estimate and related items.

**Reviews** — one per customer per product, editable and deletable by their author, with a
star breakdown and a *verified purchase* flag for people who actually bought the item.

**Basket and checkout** — a server-side basket that follows the account across devices,
save-for-later, a wishlist, an address book with a default address, and a three-step
checkout (address, payment, review) that ends on a confirmation and tracking page.

**Orders** — order numbers, a delivery timeline, invoice-style totals, printing, and
self-service cancellation before dispatch that returns stock to inventory.

**Admin** — revenue and low-stock figures, order status management with a note the customer
sees, full product CRUD with multi-image upload, and customer role management.

## How it is built

- **The server owns the money.** A single `Pricing` component decides delivery, tax and
  totals, so the basket, the checkout summary and the stored invoice always agree. The
  client never sends a price.
- **Card numbers are never stored** — only the last four digits and the network, as a
  receipt would show. Passwords are hashed with bcrypt.
- **Order status is a state machine**, so an order cannot jump from placed to delivered,
  and cancelling always restores stock.
- **Admin routes are role-protected on the server**, not just hidden in the UI.

## Tests

```bash
cd backend-java
./mvnw test                      # 9 tests, in-memory H2, no database needed
scripts/reset_and_run.sh         # reset the database and start the API
python3 scripts/smoke_test.py    # 87 end-to-end API checks
```

## Notes

Payments are simulated and nothing is dispatched; orders, stock and reviews are genuinely
stored. The storefront is deliberately unbranded — it does not borrow any real retailer's
name or imagery.
