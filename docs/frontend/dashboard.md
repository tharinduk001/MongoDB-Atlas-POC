---
title: Dashboard UI
description: Frontend single-page application architecture and design system
---

# Dashboard UI

The dashboard is a **single-page application** (SPA) built with vanilla HTML, CSS, and JavaScript — no build tools or frameworks required. It's served as a static file from the `public/` directory.

---

## UI Layout

```mermaid
block-beta
    columns 5
    block:sidebar:1
        Logo["🍃 MongoDB<br/>Atlas"]
        Nav1["📦 Products"]
        Nav2["📊 Analytics"]
        Nav3["🔍 Query Demo"]
        Nav4["☁️ Atlas Console"]
        Nav5["❤️ Health Check"]
        Status["🟢 Connected"]
    end
    block:main:4
        Header["Product Inventory — New Product Button"]
        Stats["Stats Grid: Total | Stock | Value | Avg Price"]
        Toolbar["Search | Category Filter | Sort | Refresh"]
        Table["Product Data Table (paginated)"]
        Pagination["Page Info | Page Buttons"]
    end
```

---

## Views

The dashboard has three views, toggled via sidebar navigation. Only one is visible at a time.

=== "Products View"

    The default view — full CRUD interface for managing products.

    - **Stats Row** — 4 summary cards (total products, stock, inventory value, avg price)
    - **Toolbar** — search input, category filter, sort selector, refresh button
    - **Data Table** — product list with name, category, price, stock, status, SKU, actions
    - **Pagination** — page info and navigation buttons
    - **Modal** — create / edit product form (shared)

=== "Analytics View"

    Category-level analytics from the MongoDB aggregation pipeline.

    - **Category Grid** — cards showing count, total stock, avg/min/max price per category
    - **Code Block** — the actual aggregation pipeline used (`$match → $group → $sort → $project`)

=== "Query Demo View"

    Interactive demonstration of Atlas text search and index features.

    - **Text Search** — input + search button using the `$text` index
    - **Index Config** — code block showing the text index definition with weights
    - **cURL Examples** — copy-ready API call samples for all operations

---

## Design System

### Color Tokens

| Token              | Value     | Usage                            |
| ------------------ | --------- | -------------------------------- |
| `--mongo-green`    | `#00ED64` | Primary accent, interactive      |
| `--mongo-dark`     | `#001E2B` | Page background                  |
| `--mongo-card`     | `#0D2233` | Card / panel backgrounds         |
| `--mongo-border`   | `#1C3D4F` | Borders & dividers               |
| `--mongo-muted`    | `#889397` | Secondary text                   |
| `--mongo-light`    | `#E8EDEB` | Primary text                     |
| `--danger`         | `#FF6B6B` | Delete / error states            |
| `--warning`        | `#FFD93D` | Low stock warnings               |
| `--info`           | `#4ECDC4` | Tags & category badges           |

### Typography

| Token              | Font     | Usage                 |
| ------------------ | -------- | --------------------- |
| `--font-display`   | Inter    | Headlines, stat values |
| `--font-mono`      | Inter    | Body text, UI elements |

---

## Client-Side Features

### CRUD Operations

All operations use the Fetch API against the Express server:

```javascript
// Create
const res = await fetch('/api/products', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name, category, price, stock })
});

// Read (list with filters)
const res = await fetch('/api/products?category=Electronics&sort=-price');

// Update
const res = await fetch(`/api/products/${id}`, {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ price: 1899 })
});

// Delete
const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
```

### Live Search

Search input is debounced — waits for the user to stop typing before firing the API call:

```javascript
function onSearch(value) {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    loadProducts();  // Uses /api/products/search?q=...
  }, 300);           // 300ms debounce
}
```

### Toast Notifications

Animated notification toasts slide in from the right and auto-dismiss after 3 seconds:

| Type      | Trigger                          | Style                      |
| --------- | -------------------------------- | -------------------------- |
| `success` | Product created / updated / deleted | Green border, ✅ icon    |
| `error`   | API error or connection failure  | Red border, ❌ icon        |

### Health Check

On page load, the dashboard calls `/health` and updates the sidebar status indicator:

| Database Status | Dot Color | Label            |
| --------------- | :-------: | ---------------- |
| `connected`     |    🟢     | Atlas Connected  |
| Other           |    🔴     | Not Connected    |
| Fetch failure   |    🔴     | Server Offline   |

---

## Responsive Design

The dashboard adapts to smaller screens:

| Breakpoint    | Changes                                           |
| ------------- | ------------------------------------------------- |
| ≤ 900px       | Sidebar hidden, stats grid becomes 2 columns      |
| ≤ 600px       | Stats grid becomes 2 columns, reduced padding     |
