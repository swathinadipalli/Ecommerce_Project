# ShopHub — React frontend

React 18 + Vite + Tailwind CSS + React Router. No Redux: server state lives on the server,
and the small amount of shared client state sits in three context providers.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
```

Start the backend first (see `../backend-java/README.md`). In development Vite proxies both
`/api` and `/uploads` to `http://localhost:8080`, so there is no CORS setup and no hardcoded
host anywhere in the source. For a deployed build set `VITE_API_URL`.

## Structure

```
src/
  lib/        api client (auth header, error parsing), formatting, useAsync hook
  store/      AuthContext, CartContext, WishlistContext
  components/ Header, Footer, ProductCard, Stars, Price, forms, modals, guards
  pages/      one file per screen, admin screens under pages/admin
```

## Pages

| Route | Purpose | Access |
|---|---|---|
| `/` | Hero from the live catalogue, category tiles, deals, top rated, new arrivals | Public |
| `/products` | Search, filters (category, brand, price, rating, stock, offers), sort, pagination | Public |
| `/products/:id` | Image gallery, buy box, delivery promise, reviews, related items | Public |
| `/login`, `/register` | Authentication, with optional profile photo | Public |
| `/help`, `/help/:topic` | Delivery, returns, payment and security, contact | Public |
| `/cart` | Quantities, save for later, move back, live totals | Signed in |
| `/checkout` | Three steps: address, payment, review | Signed in |
| `/orders` | Order history with delivery estimates | Signed in |
| `/orders/:id` | Tracking timeline, invoice, cancel, print | Signed in |
| `/wishlist` | Saved products | Signed in |
| `/account` | Name, phone, photo, password | Signed in |
| `/account/addresses` | Address book with a default address | Signed in |
| `/admin` | Revenue, counts, low stock, orders by status | Admin |
| `/admin/orders` | Status changes with a customer-visible note | Admin |
| `/admin/products` | Search, create, edit, delete, multi-image upload | Admin |
| `/admin/users` | Promote and demote customers | Admin |

## Design decisions

- **The interface is dense, not decorative.** One accent colour is used for actions and
  prices; everything else is a neutral grey scale. No gradient headers, no emoji icons.
- **Prices, totals and quantities are tabular-aligned** so columns line up as numbers change.
- **Every state is handled explicitly** — loading skeletons, an error panel with a retry
  button, and an empty state with a way forward.
- **Errors are shown where they happen.** Validation messages from the backend are mapped
  onto the specific field that failed, not dumped into a single banner.
- **The shop tells the truth about itself.** The footer and help pages state plainly that
  payments are simulated, and the product and checkout pages say that only the last four
  digits of a card are ever stored.
