# MongoDB Atlas POC — Product Inventory System

> A full-stack Proof of Concept demonstrating MongoDB Atlas as a cloud database backend for a Product Inventory REST API, complete with a real-time dashboard UI.

---

## Table of Contents

- [Project Overview](#project-overview)
- [High-Level Architecture](#high-level-architecture)
- [Technology Stack](#technology-stack)
- [Directory Structure](#directory-structure)
- [Database Architecture](#database-architecture)
  - [MongoDB Atlas Cluster Topology](#mongodb-atlas-cluster-topology)
  - [Connection Management](#connection-management)
  - [Connection Pool Configuration](#connection-pool-configuration)
  - [Write Concern & Read Preference](#write-concern--read-preference)
  - [Graceful Shutdown](#graceful-shutdown)
- [Schema Design](#schema-design)
  - [Product Schema](#product-schema)
  - [Embedded Sub-Document: Supplier](#embedded-sub-document-supplier)
  - [Field Validation Rules](#field-validation-rules)
  - [Schema Options](#schema-options)
  - [Virtual Fields](#virtual-fields)
  - [Middleware Hooks](#middleware-hooks)
  - [Static Methods (Model-Level)](#static-methods-model-level)
  - [Instance Methods (Document-Level)](#instance-methods-document-level)
- [Indexing Strategy](#indexing-strategy)
  - [Index Inventory](#index-inventory)
  - [Text Index & Relevance Scoring](#text-index--relevance-scoring)
  - [Compound Index Usage](#compound-index-usage)
- [API Architecture](#api-architecture)
  - [REST Endpoint Map](#rest-endpoint-map)
  - [Request / Response Lifecycle](#request--response-lifecycle)
  - [Filtering, Sorting & Pagination](#filtering-sorting--pagination)
  - [Full-Text Search](#full-text-search)
  - [Aggregation Pipeline (Analytics)](#aggregation-pipeline-analytics)
  - [Error Handling Strategy](#error-handling-strategy)
- [Middleware Pipeline](#middleware-pipeline)
- [Frontend Architecture](#frontend-architecture)
- [Data Seeding](#data-seeding)
- [Environment Configuration](#environment-configuration)
- [Boot Sequence](#boot-sequence)
- [Getting Started](#getting-started)
- [API Usage Examples](#api-usage-examples)

---

## Project Overview

This project is a **Proof of Concept** built for N-able to evaluate MongoDB Atlas as a managed cloud database solution. It implements a Product Inventory system that exercises the core capabilities of Atlas:

| Capability | How it's demonstrated |
|---|---|
| **Cloud Connectivity** | `mongodb+srv://` connection to Atlas M0/M10 cluster |
| **Schema Design** | Mongoose schema with validation, enums, embedded docs |
| **Indexing** | Text index, single-field indexes, compound indexes |
| **CRUD Operations** | Full Create / Read / Update / Delete via REST API |
| **Aggregation** | `$group`, `$match`, `$project`, `$sort` pipelines |
| **Full-Text Search** | `$text` / `$search` with weighted relevance scoring |
| **Pagination** | Skip/limit pattern with total page calculation |
| **Connection Resilience** | Pool sizing, event listeners, graceful shutdown |

---

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          CLIENT (Browser)                               │
│                                                                         │
│   ┌─────────────────────────────────────────────────────────────────┐   │
│   │              public/index.html (SPA Dashboard)                  │   │
│   │   ┌──────────┐  ┌──────────┐  ┌──────────────┐                │   │
│   │   │ Products │  │Analytics │  │  Query Demo  │                │   │
│   │   │   View   │  │   View   │  │     View     │                │   │
│   │   └────┬─────┘  └────┬─────┘  └──────┬───────┘                │   │
│   │        │              │               │                         │   │
│   │        └──────────────┼───────────────┘                         │   │
│   │                       │  fetch('/api/...')                       │   │
│   └───────────────────────┼─────────────────────────────────────────┘   │
│                           │                                             │
└───────────────────────────┼─────────────────────────────────────────────┘
                            │  HTTP (port 3000)
┌───────────────────────────┼─────────────────────────────────────────────┐
│                     EXPRESS SERVER (server.js)                           │
│                           │                                             │
│   ┌───────────────────────▼─────────────────────────────────────────┐   │
│   │                  Middleware Pipeline                             │   │
│   │  cors → json body parser → url-encoded → morgan logger          │   │
│   └───────────────────────┬─────────────────────────────────────────┘   │
│                           │                                             │
│   ┌───────────────────────▼─────────────────────────────────────────┐   │
│   │                   Route Handlers                                │   │
│   │                                                                 │   │
│   │  GET  /health ─────────────────────────────── Health Check      │   │
│   │  USE  /api/products ───────────────────────── Product CRUD      │   │
│   │  USE  express.static('public/') ───────────── Dashboard UI      │   │
│   │  USE  404 handler ─────────────────────────── Catch-all         │   │
│   │  USE  errorHandler ────────────────────────── Global errors     │   │
│   └───────────────────────┬─────────────────────────────────────────┘   │
│                           │                                             │
│   ┌───────────────────────▼─────────────────────────────────────────┐   │
│   │              Mongoose ODM (models/product.js)                   │   │
│   │   Schema ─── Validation ─── Indexes ─── Hooks ─── Methods      │   │
│   └───────────────────────┬─────────────────────────────────────────┘   │
│                           │                                             │
│   ┌───────────────────────▼─────────────────────────────────────────┐   │
│   │           Connection Layer (config/database.js)                 │   │
│   │   mongoose.connect() ─── Pool (2–10) ─── Event Listeners       │   │
│   └───────────────────────┬─────────────────────────────────────────┘   │
│                           │                                             │
└───────────────────────────┼─────────────────────────────────────────────┘
                            │  mongodb+srv:// (TLS)
┌───────────────────────────┼─────────────────────────────────────────────┐
│                    MONGODB ATLAS (Cloud)                                 │
│                           │                                             │
│   ┌───────────────────────▼─────────────────────────────────────────┐   │
│   │              Atlas Cluster (Replica Set)                        │   │
│   │                                                                 │   │
│   │   ┌──────────┐   ┌──────────┐   ┌──────────┐                  │   │
│   │   │ PRIMARY  │   │SECONDARY │   │SECONDARY │                  │   │
│   │   │  (R/W)   │◄──│  (Read)  │◄──│  (Read)  │                  │   │
│   │   └──────────┘   └──────────┘   └──────────┘                  │   │
│   │                                                                 │   │
│   │   Database: test / poc_db                                       │   │
│   │   └── Collection: products                                      │   │
│   │       ├── text_search_index (name, description, tags)           │   │
│   │       ├── category_idx                                          │   │
│   │       ├── isActive_idx                                          │   │
│   │       ├── price_idx                                             │   │
│   │       ├── category_price_idx (compound)                         │   │
│   │       └── sku_1 (unique, sparse)                                │   │
│   └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Technology Stack

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| **Runtime** | Node.js | ≥ 18.0.0 | JavaScript server runtime |
| **Framework** | Express.js | 4.19.x | HTTP server & routing |
| **ODM** | Mongoose | 8.4.x | Schema, validation, query building |
| **Database** | MongoDB Atlas | 7.x | Cloud-managed NoSQL database |
| **Logging** | Morgan | 1.10.x | HTTP request logging |
| **Security** | CORS | 2.8.x | Cross-Origin Resource Sharing |
| **Config** | dotenv | 16.4.x | Environment variable management |
| **Dev Tooling** | Nodemon | 3.1.x | Auto-restart on file changes |
| **Frontend** | Vanilla HTML/CSS/JS | — | Single-page dashboard (no framework) |

---

## Directory Structure

```
mongodb-atlas-poc/
│
├── server.js                  # Application entry point & Express setup
│
├── config/
│   └── database.js            # MongoDB Atlas connection config, pool, events
│
├── models/
│   └── product.js             # Mongoose schema, indexes, virtuals, hooks, methods
│
├── routes/
│   └── products.js            # REST API routes (CRUD + search + aggregation)
│
├── middleware/
│   └── errorHandler.js        # Global Express error handler
│
├── scripts/
│   └── seed.js                # Database seeder with 10 sample products
│
├── public/
│   └── index.html             # Single-page dashboard UI (45KB, self-contained)
│
├── .env                       # Environment variables (git-ignored)
├── .env.example               # Template for required env vars
├── package.json               # Dependencies & npm scripts
└── README.md                  # ← You are here
```

---

## Database Architecture

### MongoDB Atlas Cluster Topology

The application connects to a **MongoDB Atlas** cloud cluster using the `mongodb+srv://` protocol. Atlas provides:

- **Replica Set**: A minimum 3-node replica set (1 Primary + 2 Secondaries) for high availability
- **Automatic Failover**: If the primary node goes down, Atlas promotes a secondary within seconds
- **TLS/SSL Encryption**: All data in transit is encrypted via TLS
- **DNS Seed List** (`+srv`): The SRV connection string lets the driver automatically discover all replica set members

```
Connection String Format:
mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<dbname>?retryWrites=true&w=majority
```

### Connection Management

The connection lifecycle is managed in `config/database.js`:

```
Application Start
       │
       ▼
┌─────────────────┐     ┌──────────────────────────────────┐
│  Read .env for  │────▶│  Validate MONGODB_URI exists     │
│  MONGODB_URI    │     │  (exit with error if missing)    │
└─────────────────┘     └──────────────┬───────────────────┘
                                       │
                                       ▼
                        ┌──────────────────────────────────┐
                        │  mongoose.connect(uri, options)  │
                        │  with connection pool & timeouts │
                        └──────────────┬───────────────────┘
                                       │
                         ┌─────────────┼─────────────┐
                         ▼             ▼             ▼
                    ✅ Success     ❌ Auth Err    ❌ Timeout
                    (continue)     (hint + exit)  (hint + exit)
```

**Error Diagnostics**: The connection function provides contextual hints based on the error type:

| Error Type | Hint |
|---|---|
| `authentication` | Check username/password in connection string |
| `ECONNREFUSED` / `timeout` | Check Network Access — your IP may not be whitelisted |
| `ENOTFOUND` | Check cluster hostname in connection string |

### Connection Pool Configuration

```javascript
const MONGOOSE_OPTIONS = {
  serverSelectionTimeoutMS: 5000,   // Fail fast if Atlas is unreachable
  socketTimeoutMS:          45000,  // Close idle sockets after 45 seconds
  maxPoolSize:              10,     // Maximum concurrent connections
  minPoolSize:              2,      // Keep-alive connections (warm pool)
  retryWrites:              true,   // Automatically retry failed writes
  w:                        "majority", // Write must be acknowledged by majority of nodes
};
```

**Why these values?**

| Option | Rationale |
|---|---|
| `maxPoolSize: 10` | Sufficient for a POC; prevents overwhelming a free-tier (M0) cluster |
| `minPoolSize: 2` | Keeps 2 connections warm to avoid cold-start latency on first queries |
| `serverSelectionTimeoutMS: 5000` | Fails quickly during development instead of hanging for 30s (default) |
| `retryWrites: true` | Atlas-recommended; retries transient write failures (e.g., during failover) |
| `w: "majority"` | Ensures data is replicated to a majority of nodes before acknowledging |

### Write Concern & Read Preference

```
         Write Path                              Read Path
         ─────────                              ─────────
    App ──► PRIMARY                         App ──► PRIMARY (default)
              │                                       │
              ▼                                 (w: "majority")
         Write acknowledged                 Reads from primary ensure
         after majority of                  strong consistency —
         replica nodes confirm              always latest data
```

- **Write Concern `w: "majority"`**: A write is confirmed only after a majority of replica set members have acknowledged it. This prevents data loss if the primary fails immediately after a write.
- **Read Preference**: Default (`primary`). All reads go to the primary node, ensuring strong consistency.

### Graceful Shutdown

The application handles process termination signals to cleanly close database connections:

```
SIGTERM or SIGINT received
         │
         ▼
  Log shutdown signal
         │
         ▼
  mongoose.connection.close()
         │
         ▼
  Log confirmation
         │
         ▼
  process.exit(0)
```

**Connection Event Listeners** provide observability into the connection lifecycle:

| Event | Meaning |
|---|---|
| `connected` | Successfully connected to Atlas |
| `disconnected` | Connection lost (network issue, cluster maintenance) |
| `reconnected` | Driver automatically reconnected after a disconnect |
| `error` | A connection-level error occurred |

---

## Schema Design

### Product Schema

The `products` collection uses a single, well-defined schema that demonstrates multiple Mongoose features:

```
┌────────────────────────────────────────────────────────────────────┐
│                        Product Document                            │
├──────────────┬──────────┬──────────────────────────────────────────┤
│ Field        │ Type     │ Constraints                              │
├──────────────┼──────────┼──────────────────────────────────────────┤
│ _id          │ ObjectId │ Auto-generated by MongoDB                │
│ name         │ String   │ Required, 2–100 chars, trimmed           │
│ category     │ String   │ Required, enum (8 values), trimmed       │
│ price        │ Number   │ Required, ≥ 0                            │
│ stock        │ Number   │ Required, ≥ 0, default: 0                │
│ description  │ String   │ Optional, max 500 chars, trimmed         │
│ sku          │ String   │ Unique (sparse), trimmed, auto-generated │
│ tags         │ [String] │ Array of strings, default: []            │
│ supplier     │ Object   │ Embedded sub-document (see below)        │
│ isActive     │ Boolean  │ Default: true (for soft-delete pattern)  │
│ rating       │ Number   │ 0–5, default: 0                          │
│ createdAt    │ Date     │ Auto (timestamps: true)                  │
│ updatedAt    │ Date     │ Auto (timestamps: true)                  │
├──────────────┼──────────┼──────────────────────────────────────────┤
│ stockStatus  │ Virtual  │ Computed: out_of_stock/low_stock/        │
│              │          │ limited/in_stock                         │
│ priceFormatted│ Virtual │ Computed: "$X.XX" string                 │
└──────────────┴──────────┴──────────────────────────────────────────┘
```

### Embedded Sub-Document: Supplier

Rather than using a separate `suppliers` collection with references, the supplier data is **embedded** directly within each product document. This follows MongoDB's recommendation for 1:1 or 1:few relationships.

```
┌───────────────────────────────────────────┐
│             Supplier (embedded)            │
├──────────┬──────────┬─────────────────────┤
│ Field    │ Type     │ Constraints          │
├──────────┼──────────┼─────────────────────┤
│ name     │ String   │ Trimmed              │
│ contact  │ String   │ Trimmed              │
│ country  │ String   │ Trimmed, default:    │
│          │          │ "Sri Lanka"          │
├──────────┴──────────┴─────────────────────┤
│ _id: false  (no separate ObjectId)         │
└───────────────────────────────────────────┘
```

**Design Decision — Embedding vs. Referencing:**

| Factor | Embedding (✅ chosen) | Referencing |
|---|---|---|
| Read performance | Single query returns all data | Requires `$lookup` (join) |
| Data duplication | Possible if same supplier in many products | No duplication |
| Update pattern | Must update in each product | Single update |
| Best for | POC / low-cardinality relationships | High-cardinality, many-to-many |

### Field Validation Rules

Mongoose enforces these at the application level before data reaches MongoDB:

```javascript
// Category must be one of these exact values:
enum: [
  "Electronics", "Software", "Hardware", "Cloud Services",
  "Networking", "Storage", "Security", "Other"
]

// Name constraints:
minlength: 2    // Prevents empty/meaningless names
maxlength: 100  // Prevents unreasonable lengths

// Price & Stock:
min: 0          // No negative values

// SKU:
unique: true    // No duplicate SKUs
sparse: true    // Multiple documents CAN have null/missing SKU
```

### Schema Options

```javascript
{
  timestamps:  true,               // Adds createdAt + updatedAt automatically
  toJSON:      { virtuals: true }, // Include virtuals when converting to JSON
  toObject:    { virtuals: true }, // Include virtuals when converting to Object
}
```

### Virtual Fields

Virtuals are computed properties that are **not stored in the database** — they are calculated on-the-fly when a document is read:

```
                    ┌──────────┐
                    │  stock   │
                    │  value   │
                    └────┬─────┘
                         │
              ┌──────────┼──────────┐
              ▼          ▼          ▼
         stock = 0   stock ≤ 5   stock ≤ 20   stock > 20
              │          │          │              │
              ▼          ▼          ▼              ▼
        "out_of_stock" "low_stock" "limited"  "in_stock"
```

| Virtual | Input | Output |
|---|---|---|
| `stockStatus` | `stock` value | `out_of_stock`, `low_stock`, `limited`, or `in_stock` |
| `priceFormatted` | `price` value | `"$1,999.00"` formatted string |

### Middleware Hooks

Mongoose middleware intercepts operations at specific lifecycle points:

```
Pre-Save Hook                          Post-Save Hook
──────────                             ───────────
Before document                        After document
is saved to DB                         is saved to DB
     │                                      │
     ├─ Auto-generate SKU                   └─ Console log:
     │  if not provided                        "📦 Product saved:
     │  Format: {CAT}-{TIMESTAMP}               [SKU] Name"
     │  e.g., "ELE-M1K2N3"
     │
     └─ Normalize tags
        to lowercase + trim
```

**SKU Auto-Generation Logic:**

```
Category = "Electronics"
                │
                ▼
     prefix = "ELE"  (first 3 chars, uppercased)
                │
                ▼
     timestamp = Date.now().toString(36).toUpperCase()
                │
                ▼
     SKU = "ELE-M1K2N3O4"
```

### Static Methods (Model-Level)

Called on the `Product` model (not on individual documents):

| Method | Purpose | MongoDB Features Used |
|---|---|---|
| `Product.search(query, limit)` | Full-text search with relevance | `$text`, `$search`, `$meta: "textScore"` |
| `Product.getStats()` | Category-level analytics | Aggregation: `$match`, `$group`, `$sort`, `$project` |

### Instance Methods (Document-Level)

Called on individual product documents:

| Method | Purpose | Pattern |
|---|---|---|
| `product.softDelete()` | Mark product as inactive instead of removing | Soft-delete: sets `isActive = false` |

---

## Indexing Strategy

Indexes are critical for Atlas query performance. This project defines **6 indexes** on the `products` collection:

### Index Inventory

```
┌────────────────────────┬────────────────────────┬────────────────────────────────────┐
│ Index Name             │ Fields                 │ Purpose                            │
├────────────────────────┼────────────────────────┼────────────────────────────────────┤
│ _id_ (default)         │ { _id: 1 }             │ Primary key (auto by MongoDB)      │
│ text_search_index      │ { name: "text",        │ Full-text search with weighted     │
│                        │   description: "text", │ relevance scoring                  │
│                        │   tags: "text" }       │                                    │
│ category_idx           │ { category: 1 }        │ Filter by category                 │
│ isActive_idx           │ { isActive: 1 }        │ Filter active/inactive products    │
│ price_idx              │ { price: 1 }           │ Sort/filter by price               │
│ category_price_idx     │ { category: 1,         │ Category + price range queries     │
│                        │   price: 1 }           │ (compound)                         │
│ sku_1 (unique, sparse) │ { sku: 1 }             │ SKU uniqueness constraint          │
└────────────────────────┴────────────────────────┴────────────────────────────────────┘
```

### Text Index & Relevance Scoring

The text index enables `$text` queries with weighted relevance:

```
              Search Query: "cloud aws storage"
                         │
                         ▼
              ┌────────────────────┐
              │   $text: $search   │
              └────────┬───────────┘
                       │
         ┌─────────────┼─────────────┐
         ▼             ▼             ▼
    name (×3)    description (×2)  tags (×1)
    ─────────    ───────────────   ─────────
    Highest      Medium           Lowest
    weight       weight           weight
         │             │             │
         └─────────────┼─────────────┘
                       ▼
              ┌────────────────────┐
              │  $meta: textScore  │
              │  (relevance rank)  │
              └────────────────────┘
              Results sorted by score
```

**Weight Rationale:**
- **name (weight: 3)**: Product name matches are most relevant
- **description (weight: 2)**: Description matches are moderately relevant
- **tags (weight: 1)**: Tag matches provide supplementary relevance

### Compound Index Usage

The `category_price_idx` supports efficient queries that filter by category AND sort/filter by price:

```javascript
// This query uses the compound index efficiently:
Product.find({ category: "Electronics", price: { $gte: 100, $lte: 2000 } })

// Index scan path:
//   category_price_idx: { category: 1, price: 1 }
//                           │              │
//                           ▼              ▼
//                    Match "Electronics"  Range scan 100–2000
//                    (equality prefix)    (range suffix)
```

---

## API Architecture

### REST Endpoint Map

```
BASE URL: http://localhost:3000

┌──────────┬──────────────────────────┬───────────────────────────────────────┐
│ Method   │ Endpoint                 │ Description                           │
├──────────┼──────────────────────────┼───────────────────────────────────────┤
│ GET      │ /health                  │ Server & database health check        │
├──────────┼──────────────────────────┼───────────────────────────────────────┤
│ GET      │ /api/products            │ List products (paginated, filtered)   │
│ GET      │ /api/products/:id        │ Get single product by ID              │
│ GET      │ /api/products/search     │ Full-text search (Atlas text index)   │
│ GET      │ /api/products/stats      │ Aggregation analytics by category     │
│ POST     │ /api/products            │ Create a new product                  │
│ PUT      │ /api/products/:id        │ Update a product (partial)            │
│ DELETE   │ /api/products/:id        │ Delete a product (hard delete)        │
├──────────┼──────────────────────────┼───────────────────────────────────────┤
│ GET      │ /                        │ Serves dashboard UI (index.html)      │
│ ANY      │ * (catch-all)            │ Returns 404 JSON error                │
└──────────┴──────────────────────────┴───────────────────────────────────────┘
```

### Request / Response Lifecycle

Every API request follows this path through the application:

```
Incoming HTTP Request
        │
        ▼
┌─────────────────┐
│      CORS       │  Allow cross-origin requests
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   Body Parser   │  Parse JSON (up to 10MB) & URL-encoded bodies
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│     Morgan      │  Log: "GET /api/products 200 12ms" (dev format)
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Static Files   │  Check if request matches a file in public/
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Route Match?   │──── YES ──► Route Handler (product CRUD / health)
└────────┬────────┘                        │
         │ NO                              ▼
         ▼                         ┌───────────────┐
┌─────────────────┐                │ Mongoose ODM  │  Schema validation, query
│  404 Handler    │                │ ──► MongoDB   │  execution via connection pool
└────────┬────────┘                └───────┬───────┘
         │                                 │
         ▼                                 ▼
┌─────────────────┐                ┌───────────────┐
│ Error Handler   │◄───────────────│   next(err)   │  Any thrown errors bubble up
│ (errorHandler)  │                └───────────────┘
└────────┬────────┘
         │
         ▼
   JSON Response: { success, data/message, [errors] }
```

### Filtering, Sorting & Pagination

The `GET /api/products` endpoint supports these query parameters:

| Parameter | Type | Default | Description |
|---|---|---|---|
| `category` | String | — | Filter by exact category match |
| `minPrice` | Number | — | Minimum price (inclusive) |
| `maxPrice` | Number | — | Maximum price (inclusive) |
| `inStock` | Boolean | — | Only products with stock > 0 |
| `page` | Number | `1` | Page number |
| `limit` | Number | `10` | Items per page (max: 50) |
| `sort` | String | `-createdAt` | Sort field(s). Prefix `-` for descending |

**Pagination Flow:**

```
Request: GET /api/products?page=2&limit=10&category=Electronics

         ┌────────────────────────────────────────────┐
         │           Build MongoDB Query               │
         │                                             │
         │   filter = {                                │
         │     isActive: true,                         │
         │     category: "Electronics"                 │
         │   }                                         │
         │   skip   = (2 - 1) × 10 = 10               │
         │   limit  = 10                               │
         │   sort   = "-createdAt"                     │
         └──────────────────┬─────────────────────────┘
                            │
                            ▼
         ┌────────────────────────────────────────────┐
         │         Execute in Parallel                 │
         │                                             │
         │  Promise.all([                              │
         │    Product.find(filter)                     │
         │      .sort("-createdAt")                    │
         │      .skip(10).limit(10),                   │
         │    Product.countDocuments(filter)            │
         │  ])                                         │
         └──────────────────┬─────────────────────────┘
                            │
                            ▼
         Response: {
           success: true,
           count: 10,         // items in this page
           total: 25,         // total matching docs
           page: 2,
           totalPages: 3,     // ceil(25 / 10)
           data: [...]
         }
```

### Full-Text Search

The search endpoint leverages MongoDB's `$text` operator with the weighted text index:

```
Request: GET /api/products/search?q=cisco+network

                 ┌──────────────┐
                 │  Parse "q"   │
                 └──────┬───────┘
                        │
                        ▼
           ┌──────────────────────────┐
           │  Product.find(           │
           │    { $text:              │
           │      { $search: "cisco  │
           │        network" },       │
           │      isActive: true      │
           │    },                    │
           │    { score:              │
           │      { $meta:           │
           │        "textScore" }    │
           │    }                     │
           │  )                       │
           │  .sort({ score:          │
           │    { $meta:             │
           │      "textScore" }      │
           │  })                      │
           │  .limit(10)              │
           └──────────────────────────┘
                        │
                        ▼
          Results ranked by relevance
          (name matches weighted 3×)
```

### Aggregation Pipeline (Analytics)

The `GET /api/products/stats` endpoint runs **two aggregation pipelines** in sequence:

**Pipeline 1 — Category Breakdown:**

```
┌──────────┐    ┌──────────────┐    ┌──────────────────────┐    ┌────────────┐
│  $match  │───▶│    $group     │───▶│       $sort           │───▶│  $project  │
│ isActive │    │ by category  │    │  count descending    │    │  reshape   │
│ = true   │    │ count, avg,  │    │                      │    │  output    │
│          │    │ min, max,    │    │                      │    │            │
│          │    │ totalStock   │    │                      │    │            │
└──────────┘    └──────────────┘    └──────────────────────┘    └────────────┘
```

**Pipeline 2 — Overall Summary:**

```
┌──────────┐    ┌──────────────────────────────────────────┐    ┌────────────┐
│  $match  │───▶│               $group                      │───▶│  $project  │
│ isActive │    │  _id: null (entire collection)            │    │  cleanup   │
│ = true   │    │  totalProducts: { $sum: 1 }               │    │            │
│          │    │  totalStock:    { $sum: "$stock" }         │    │            │
│          │    │  totalValue:    { $sum: price × stock }    │    │            │
│          │    │  avgPrice:      { $avg: "$price" }         │    │            │
└──────────┘    └──────────────────────────────────────────┘    └────────────┘
```

### Error Handling Strategy

Errors are handled at **three levels**:

```
Level 1: Route Handler (local)
─────────────────────────────
├── Validation errors     → 400 + error messages array
├── Duplicate key (SKU)   → 409 "SKU already exists"
├── Invalid ObjectId      → 400 "Invalid product ID format"
└── Not found             → 404 "Product not found"

Level 2: Global Error Handler (middleware/errorHandler.js)
─────────────────────────────────────────────────────────
├── CastError             → 400 "Invalid {path}: {value}"
├── Duplicate key (11000) → 409 "Duplicate value for field: {field}"
├── All other errors      → 500 "Internal Server Error"
└── Dev mode only:        → includes stack trace in response

Level 3: Unhandled Cases
────────────────────────
└── 404 catch-all         → "Route {METHOD} {PATH} not found"
```

---

## Middleware Pipeline

The Express middleware stack is applied in this exact order:

```
 1. cors()                         Cross-origin request handling
 2. express.json({ limit: "10mb" })  Parse JSON request bodies
 3. express.urlencoded()             Parse form-encoded bodies
 4. morgan("dev" | "combined")       HTTP request logging
 5. express.static("public/")        Serve dashboard files
 6. ─── Route Handlers ───           Business logic
 7. 404 handler                      Catch unmatched routes
 8. errorHandler                     Catch all errors from next(err)
```

**Morgan Log Format:**

| Environment | Format | Example Output |
|---|---|---|
| Development | `dev` | `GET /api/products 200 12.345 ms` |
| Production | `combined` | Full Apache-style log with IP, user-agent, etc. |

---

## Frontend Architecture

The dashboard is a **single-page application** (SPA) built with vanilla HTML, CSS, and JavaScript — no build tools or frameworks required. It's served as a static file from the `public/` directory.

### UI Structure

```
┌─────────────────────────────────────────────────────────────────┐
│                         Layout (flex)                            │
│                                                                  │
│  ┌──────────┐  ┌───────────────────────────────────────────┐    │
│  │          │  │                 Main Content               │    │
│  │ Sidebar  │  │                                            │    │
│  │          │  │  ┌──── View: Products ────────────────┐   │    │
│  │ □ Logo   │  │  │  Stats Grid (4 summary cards)      │   │    │
│  │          │  │  │  Toolbar (search, filter, sort)     │   │    │
│  │ □ Prods  │  │  │  Data Table (paginated)             │   │    │
│  │ □ Stats  │  │  │  Pagination Controls                │   │    │
│  │ □ Query  │  │  └───────────────────────────────────┘   │    │
│  │          │  │                                            │    │
│  │ □ Atlas  │  │  ┌──── View: Analytics (hidden) ─────┐   │    │
│  │ □ Health │  │  │  Category Breakdown Grid            │   │    │
│  │          │  │  │  Aggregation Pipeline Code          │   │    │
│  │ ● Status │  │  └───────────────────────────────────┘   │    │
│  └──────────┘  │                                            │    │
│                │  ┌──── View: Query Demo (hidden) ────┐   │    │
│                │  │  Text Search Input                  │   │    │
│                │  │  Index Config Code Block            │   │    │
│                │  │  cURL Examples                      │   │    │
│                │  └───────────────────────────────────┘   │    │
│                └───────────────────────────────────────────┘    │
│                                                                  │
│  ┌──── Modal Overlay (hidden) ────────────────────────────────┐ │
│  │  Form: Create / Edit Product                                │ │
│  │  Fields: name, category, price, stock, description, sku,    │ │
│  │          tags                                                │ │
│  └─────────────────────────────────────────────────────────────┘ │
│                                                                  │
│  ┌──── Toast Container (fixed top-right) ─────────────────────┐ │
│  │  Success / Error notification toasts                        │ │
│  └─────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

### Design System

| Token | Value | Usage |
|---|---|---|
| `--mongo-green` | `#00ED64` | Primary accent, interactive elements |
| `--mongo-dark` | `#001E2B` | Background |
| `--mongo-card` | `#0D2233` | Card/panel backgrounds |
| `--mongo-border` | `#1C3D4F` | Borders & dividers |
| `--mongo-muted` | `#889397` | Secondary text |
| `--mongo-light` | `#E8EDEB` | Primary text |
| `--danger` | `#FF6B6B` | Delete/error states |
| `--warning` | `#FFD93D` | Low stock warnings |
| `--info` | `#4ECDC4` | Tags & badges |
| `--font-display` | Inter | Headlines & stat values |
| `--font-mono` | Inter | Body text & UI elements |

### Client-Side Features

| Feature | Implementation |
|---|---|
| **View Routing** | `showView('products'|'stats'|'queries')` toggles div visibility |
| **CRUD Operations** | Fetch API calls to `/api/products` endpoints |
| **Live Search** | Debounced input → `GET /api/products/search?q=...` |
| **Pagination** | Dynamic page buttons with active state highlighting |
| **Toast Notifications** | Animated slide-in/fade-out success/error toasts |
| **Health Check** | Polls `/health` on load, updates sidebar status dot |
| **Modal Forms** | Shared create/edit modal with field pre-population |

---

## Data Seeding

The `scripts/seed.js` script populates the database with **10 sample products** spanning all categories:

```
npm run seed
```

**Seed Flow:**

```
┌──────────────┐     ┌──────────────────┐     ┌─────────────────┐
│ Connect to   │────▶│ deleteMany({})   │────▶│ insertMany(10)  │
│ Atlas        │     │ Clear existing   │     │ Sample products │
└──────────────┘     └──────────────────┘     └────────┬────────┘
                                                       │
                                                       ▼
                                              ┌─────────────────┐
                                              │ Close connection│
                                              │ & exit          │
                                              └─────────────────┘
```

**Sample Product Categories:**

| Category | Example Products |
|---|---|
| Cloud Services | MongoDB Atlas M10 Cluster, AWS EC2 Reserved Instance |
| Electronics | MacBook Pro 14" M3 Pro, Logitech MX Keys |
| Hardware | Dell PowerEdge R750 Server |
| Networking | Cisco Catalyst 9300 Switch |
| Software | Windows Server 2022, Azure DevOps License |
| Security | Fortinet FortiGate 60F |
| Storage | Samsung 970 EVO Plus 2TB NVMe |

---

## Environment Configuration

| Variable | Required | Default | Description |
|---|---|---|---|
| `MONGODB_URI` | ✅ Yes | — | Atlas connection string (`mongodb+srv://...`) |
| `PORT` | No | `3000` | HTTP server port |
| `NODE_ENV` | No | `development` | `development` or `production` |

**Impact of `NODE_ENV`:**

| Feature | Development | Production |
|---|---|---|
| Morgan log format | `dev` (concise) | `combined` (full Apache) |
| Error stack traces | Included in API responses | Hidden from responses |

---

## Boot Sequence

```
1. require("dotenv").config()         Load .env variables
2. require express, cors, morgan,     Import dependencies
   path, database, routes, errorHandler
3. const app = express()              Create Express app
4. app.use(middleware)                 Register middleware stack
5. app.use("/api/products", routes)   Mount API routes
6. app.use(404Handler)                Register catch-all
7. app.use(errorHandler)              Register error handler
8. await connectDB()                  Connect to MongoDB Atlas
9. app.listen(PORT)                   Start HTTP server
                │
                ▼
   Console Output:
   ─────────────────────────────────────────────────
   🚀 Server running on   http://localhost:3000
   📋 Dashboard UI:       http://localhost:3000
   🔍 Health check:       http://localhost:3000/health
   📡 Products API:       http://localhost:3000/api/products
   ─────────────────────────────────────────────────
```

---

## Getting Started

### Prerequisites

- **Node.js** ≥ 18.0.0
- **MongoDB Atlas** account with a cluster (free M0 tier works)
- Your IP address whitelisted in Atlas Network Access

### Installation

```bash
# 1. Clone the repository
git clone <repo-url>
cd mongodb-atlas-poc

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
# Edit .env with your Atlas connection string

# 4. Seed the database (optional)
npm run seed

# 5. Start the development server
npm run dev
```

### Available Scripts

| Script | Command | Description |
|---|---|---|
| `dev` | `npm run dev` | Start with Nodemon (auto-reload) |
| `start` | `npm start` | Start in production mode |
| `seed` | `npm run seed` | Seed database with 10 sample products |

---

## API Usage Examples

### Create a Product

```bash
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Atlas M10 Cluster",
    "category": "Cloud Services",
    "price": 57,
    "stock": 999,
    "description": "Dedicated cluster — 2GB RAM",
    "tags": ["mongodb", "cloud"]
  }'
```

### List with Filters

```bash
curl "http://localhost:3000/api/products?category=Electronics&minPrice=100&sort=-price&page=1&limit=5"
```

### Full-Text Search

```bash
curl "http://localhost:3000/api/products/search?q=cisco+network"
```

### Get Aggregation Stats

```bash
curl "http://localhost:3000/api/products/stats"
```

### Update a Product

```bash
curl -X PUT http://localhost:3000/api/products/<id> \
  -H "Content-Type: application/json" \
  -d '{"price": 1899, "stock": 8}'
```

### Delete a Product

```bash
curl -X DELETE http://localhost:3000/api/products/<id>
```

### Health Check

```bash
curl http://localhost:3000/health
```

**Response:**

```json
{
  "status": "healthy",
  "timestamp": "2026-06-08T10:00:00.000Z",
  "service": "MongoDB Atlas POC",
  "database": {
    "status": "connected",
    "host": "cluster0-shard-00-00.u0dqsyt.mongodb.net",
    "name": "test"
  },
  "node": "v22.x.x",
  "uptime": "120s"
}
```

---

> **Author**: Tharindu — Atlas POC  
> **License**: MIT
