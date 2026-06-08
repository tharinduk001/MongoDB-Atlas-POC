---
title: Indexing Strategy
description: MongoDB index design for text search, single-field, and compound queries
---

# Indexing Strategy

Indexes are critical for Atlas query performance. This project defines **6 indexes** on the `products` collection.

---

## Index Inventory

| Index Name           | Fields                                   | Type       | Purpose                                    |
| -------------------- | ---------------------------------------- | ---------- | ------------------------------------------ |
| `_id_`               | `{ _id: 1 }`                             | Default    | Primary key (auto-created by MongoDB)       |
| `text_search_index`  | `{ name, description, tags: "text" }`    | Text       | Full-text search with weighted relevance    |
| `category_idx`       | `{ category: 1 }`                        | Single     | Filter by category                          |
| `isActive_idx`       | `{ isActive: 1 }`                        | Single     | Filter active / inactive products           |
| `price_idx`          | `{ price: 1 }`                           | Single     | Sort or filter by price                     |
| `category_price_idx` | `{ category: 1, price: 1 }`             | Compound   | Category + price range queries              |
| `sku_1`              | `{ sku: 1 }`                             | Unique     | SKU uniqueness constraint (sparse)          |

---

## Index Definitions in Code

```javascript title="models/product.js" linenums="111"
// Text index — full-text search across name, description, and tags
productSchema.index(
  { name: "text", description: "text", tags: "text" },
  { name: "text_search_index", weights: { name: 3, description: 2, tags: 1 } }
);

// Single-field indexes for common filter queries
productSchema.index({ category: 1 },            { name: "category_idx" });
productSchema.index({ isActive: 1 },            { name: "isActive_idx" });
productSchema.index({ price: 1 },               { name: "price_idx" });

// Compound index for category + price range queries
productSchema.index({ category: 1, price: 1 },  { name: "category_price_idx" });
```

---

## Text Index & Relevance Scoring

The text index enables `$text` queries with **weighted relevance scoring**. When a search query matches multiple fields, the weight determines how much each field contributes to the final score.

```mermaid
flowchart TD
    Q["Search: 'cloud aws storage'"] --> TX["$text: { $search }"]
    TX --> N["name field<br/>weight: <b>3×</b>"]
    TX --> D["description field<br/>weight: <b>2×</b>"]
    TX --> T["tags field<br/>weight: <b>1×</b>"]
    N & D & T --> SC["$meta: textScore<br/>(combined relevance)"]
    SC --> SORT["Results sorted by score<br/>highest relevance first"]
```

!!! info "Weight Rationale"

    | Field         | Weight | Reasoning                                            |
    | ------------- | :----: | ---------------------------------------------------- |
    | `name`        |   3    | Product name is the most relevant match signal        |
    | `description` |   2    | Description provides moderate context                 |
    | `tags`        |   1    | Tags are supplementary keyword signals                |

### How Text Search Works

```javascript
// Search query
Product.find(
  { $text: { $search: "cloud aws" } },        // (1)!
  { score: { $meta: "textScore" } }            // (2)!
)
  .sort({ score: { $meta: "textScore" } })     // (3)!
  .limit(10);
```

1. MongoDB splits `"cloud aws"` into tokens and matches against all text-indexed fields
2. Projects the computed relevance score into the result set
3. Sorts results by relevance — best matches first

---

## Compound Index

The `category_price_idx` compound index supports efficient queries that **filter by category AND sort/filter by price** in a single index scan.

```mermaid
flowchart LR
    Q["Query:<br/>category = 'Electronics'<br/>price: 100–2000"] --> IDX["category_price_idx<br/>{ category: 1, price: 1 }"]
    IDX --> EQ["Step 1: Equality prefix<br/>Match 'Electronics'"]
    EQ --> RNG["Step 2: Range suffix<br/>Scan price 100–2000"]
    RNG --> RES["Efficient results<br/>(no collection scan)"]
```

!!! example "Query That Uses the Compound Index"

    ```javascript
    Product.find({
      category: "Electronics",
      price: { $gte: 100, $lte: 2000 }
    });
    ```

    MongoDB uses `category_price_idx` to:

    1. **Equality match** on `category` (the prefix of the index)
    2. **Range scan** on `price` (the suffix of the index)

    Without this compound index, MongoDB would need to scan all documents matching the category and then filter by price in memory.

---

## Sparse Index (SKU)

The `sku` field has a **unique** + **sparse** index:

```javascript
sku: {
  type:   String,
  unique: true,   // No two products can share the same SKU
  sparse: true,   // BUT multiple products CAN have null/missing SKU
}
```

!!! warning "Why Sparse?"
    Without `sparse: true`, a unique index would prevent more than one document from having a `null` SKU value. Since SKUs are auto-generated in the pre-save hook, documents created via `insertMany()` (which skips hooks) might not have a SKU initially. The sparse index solves this by excluding `null` values from the uniqueness constraint.
