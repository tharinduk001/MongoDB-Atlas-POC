---
title: API Endpoints
description: Complete REST API reference with request/response examples
---

# API Endpoints

Base URL: `http://localhost:3000`

---

## Endpoint Map

| Method     | Endpoint                   | Description                              |
| ---------- | -------------------------- | ---------------------------------------- |
| `GET`      | `/health`                  | Server & database health check           |
| `GET`      | `/api/products`            | List products (paginated, filtered)      |
| `GET`      | `/api/products/:id`        | Get single product by ObjectId           |
| `GET`      | `/api/products/search`     | Full-text search (Atlas text index)      |
| `GET`      | `/api/products/stats`      | Aggregation analytics by category        |
| `POST`     | `/api/products`            | Create a new product                     |
| `PUT`      | `/api/products/:id`        | Update a product (partial)               |
| `DELETE`   | `/api/products/:id`        | Delete a product (hard delete)           |
| `GET`      | `/`                        | Serves dashboard UI                      |

---

## Health Check

=== "Request"

    ```bash
    curl http://localhost:3000/health
    ```

=== "Response (200)"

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

## List Products

`GET /api/products`

### Query Parameters

| Parameter  | Type    | Default       | Description                                      |
| ---------- | ------- | ------------- | ------------------------------------------------ |
| `category` | String  | —             | Filter by exact category match                   |
| `minPrice` | Number  | —             | Minimum price (inclusive)                         |
| `maxPrice` | Number  | —             | Maximum price (inclusive)                         |
| `inStock`  | Boolean | —             | Only products with `stock > 0`                   |
| `page`     | Number  | `1`           | Page number                                      |
| `limit`    | Number  | `10`          | Items per page (max: 50)                         |
| `sort`     | String  | `-createdAt`  | Sort field. Prefix `-` for descending            |

=== "Request"

    ```bash
    curl "http://localhost:3000/api/products?category=Electronics&minPrice=100&sort=-price&page=1&limit=5"
    ```

=== "Response (200)"

    ```json
    {
      "success": true,
      "count": 2,
      "total": 2,
      "page": 1,
      "totalPages": 1,
      "data": [
        {
          "_id": "665abc...",
          "name": "MacBook Pro 14\" M3 Pro",
          "category": "Electronics",
          "price": 1999.00,
          "stock": 12,
          "sku": "ELE-M1K2N3",
          "tags": ["apple", "laptop"],
          "isActive": true,
          "stockStatus": "in_stock",
          "priceFormatted": "$1999.00"
        }
      ]
    }
    ```

### Pagination Flow

```mermaid
flowchart TD
    REQ["GET /api/products?page=2&limit=10&category=Electronics"] --> FILTER
    FILTER["Build filter:<br/>{ isActive: true, category: 'Electronics' }"] --> CALC
    CALC["Calculate:<br/>skip = (2 - 1) × 10 = 10"] --> PAR

    PAR["Promise.all()"] --> Q1["Product.find(filter)<br/>.sort('-createdAt')<br/>.skip(10).limit(10)"]
    PAR --> Q2["Product.countDocuments(filter)"]

    Q1 --> RES
    Q2 --> RES

    RES["Response:<br/>count: 10, total: 25,<br/>page: 2, totalPages: 3"]
```

---

## Get Single Product

=== "Request"

    ```bash
    curl http://localhost:3000/api/products/665abc123def456789012345
    ```

=== "Response (200)"

    ```json
    {
      "success": true,
      "data": {
        "_id": "665abc123def456789012345",
        "name": "MacBook Pro 14\" M3 Pro",
        "category": "Electronics",
        "price": 1999.00,
        "stock": 12,
        "description": "Apple M3 Pro chip, 18GB unified memory",
        "sku": "ELE-M1K2N3",
        "tags": ["apple", "laptop", "m3"],
        "supplier": {
          "name": "Apple Inc.",
          "country": "USA"
        },
        "isActive": true,
        "rating": 4.9,
        "stockStatus": "in_stock",
        "priceFormatted": "$1999.00",
        "createdAt": "2026-06-08T10:00:00.000Z",
        "updatedAt": "2026-06-08T10:00:00.000Z"
      }
    }
    ```

=== "Error (400)"

    ```json
    {
      "success": false,
      "message": "Invalid product ID format"
    }
    ```

=== "Error (404)"

    ```json
    {
      "success": false,
      "message": "Product not found"
    }
    ```

---

## Full-Text Search

`GET /api/products/search?q=<keyword>`

Uses MongoDB's `$text` operator with the weighted text index for relevance-ranked results.

=== "Request"

    ```bash
    curl "http://localhost:3000/api/products/search?q=cisco+network&limit=5"
    ```

=== "Response (200)"

    ```json
    {
      "success": true,
      "query": "cisco network",
      "count": 1,
      "data": [
        {
          "_id": "665abc...",
          "name": "Cisco Catalyst 9300 Switch",
          "category": "Networking",
          "price": 3200.00,
          "tags": ["cisco", "switch", "network", "poe"],
          "score": 4.25
        }
      ]
    }
    ```

---

## Aggregation Stats

`GET /api/products/stats`

Runs two aggregation pipelines — one for per-category breakdown, one for overall summary.

=== "Request"

    ```bash
    curl http://localhost:3000/api/products/stats
    ```

=== "Response (200)"

    ```json
    {
      "success": true,
      "data": {
        "summary": {
          "totalProducts": 10,
          "totalStock": 1862,
          "totalValue": 1524385.50,
          "avgPrice": 2028.60
        },
        "byCategory": [
          {
            "category": "Cloud Services",
            "count": 2,
            "totalStock": 1499,
            "avgPrice": 628.50,
            "maxPrice": 1200.00,
            "minPrice": 57.00
          }
        ]
      }
    }
    ```

### Aggregation Pipeline

```mermaid
flowchart LR
    A["$match<br/>isActive: true"] --> B["$group<br/>by category"]
    B --> C["$sort<br/>count desc"]
    C --> D["$project<br/>reshape output"]
```

---

## Create Product

=== "Request"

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

=== "Response (201)"

    ```json
    {
      "success": true,
      "message": "Product created successfully",
      "data": { "..." }
    }
    ```

=== "Validation Error (400)"

    ```json
    {
      "success": false,
      "message": "Validation failed",
      "errors": [
        "Product name is required",
        "Category is required"
      ]
    }
    ```

=== "Duplicate SKU (409)"

    ```json
    {
      "success": false,
      "message": "SKU already exists"
    }
    ```

---

## Update Product

`PUT /api/products/:id` — partial updates supported via `$set`.

=== "Request"

    ```bash
    curl -X PUT http://localhost:3000/api/products/665abc123def456789012345 \
      -H "Content-Type: application/json" \
      -d '{"price": 1899, "stock": 8}'
    ```

=== "Response (200)"

    ```json
    {
      "success": true,
      "message": "Product updated successfully",
      "data": { "..." }
    }
    ```

!!! note "Update Behavior"
    Updates use `findByIdAndUpdate` with `{ new: true, runValidators: true }`:

    - **`new: true`** — returns the updated document (not the old one)
    - **`runValidators: true`** — enforces schema validation on the updated fields

---

## Delete Product

=== "Request"

    ```bash
    curl -X DELETE http://localhost:3000/api/products/665abc123def456789012345
    ```

=== "Response (200)"

    ```json
    {
      "success": true,
      "message": "Product \"MacBook Pro 14\" deleted successfully",
      "data": {
        "id": "665abc123def456789012345",
        "name": "MacBook Pro 14\" M3 Pro"
      }
    }
    ```

!!! warning "Hard Delete"
    This endpoint performs a **hard delete** — the document is permanently removed from MongoDB. For soft deletion (hiding without removing), use the `product.softDelete()` instance method in application code.
