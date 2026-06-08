---
title: Schema Design
description: Mongoose schema design including validation, embedded documents, virtuals, hooks, and methods
---

# Schema Design

The `products` collection uses a single, well-defined Mongoose schema that demonstrates validation, embedded documents, virtuals, middleware hooks, and both static and instance methods.

---

## Product Document Structure

```mermaid
erDiagram
    Product {
        ObjectId _id PK "Auto-generated"
        String name "Required, 2-100 chars"
        String category "Required, enum"
        Number price "Required, >= 0"
        Number stock "Required, >= 0, default 0"
        String description "Optional, max 500 chars"
        String sku UK "Unique, sparse, auto-generated"
        Array tags "Array of strings"
        Boolean isActive "Default true"
        Number rating "0-5, default 0"
        Date createdAt "Auto (timestamps)"
        Date updatedAt "Auto (timestamps)"
    }

    Supplier {
        String name "Trimmed"
        String contact "Trimmed"
        String country "Default: Sri Lanka"
    }

    Product ||--o| Supplier : "embeds"
```

---

## Full Schema Definition

```javascript title="models/product.js" linenums="24"
const productSchema = new mongoose.Schema(
  {
    name: {
      type:      String,
      required:  [true, "Product name is required"],   // (1)!
      trim:      true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [100, "Name cannot exceed 100 characters"],
    },

    category: {
      type:     String,
      required: [true, "Category is required"],
      trim:     true,
      enum: {                                          // (2)!
        values: [
          "Electronics", "Software", "Hardware",
          "Cloud Services", "Networking", "Storage",
          "Security", "Other",
        ],
        message: "{VALUE} is not a valid category",
      },
    },

    price: {
      type:     Number,
      required: [true, "Price is required"],
      min:      [0, "Price cannot be negative"],
    },

    stock: {
      type:     Number,
      required: [true, "Stock quantity is required"],
      min:      [0, "Stock cannot be negative"],
      default:  0,
    },

    description: {
      type:      String,
      trim:      true,
      maxlength: [500, "Description cannot exceed 500 chars"],
    },

    sku: {
      type:   String,
      trim:   true,
      unique: true,                                    // (3)!
      sparse: true,                                    // (4)!
    },

    tags: {
      type:    [String],
      default: [],
    },

    supplier: supplierSchema,                          // (5)!

    isActive: {
      type:    Boolean,
      default: true,                                   // (6)!
    },

    rating: {
      type:    Number,
      min:     0,
      max:     5,
      default: 0,
    },
  },
  {
    timestamps: true,                                  // (7)!
    toJSON:     { virtuals: true },
    toObject:   { virtuals: true },
  }
);
```

1. **Custom error messages** — Mongoose returns these instead of generic errors
2. **Enum validation** — Only these 8 categories are accepted; rejects anything else with a clear message
3. **Unique constraint** — MongoDB creates a unique index on SKU
4. **Sparse index** — Allows multiple documents to have `null` / missing SKU (without sparse, two `null` SKUs would conflict)
5. **Embedded sub-document** — Supplier data lives inside the product document (see below)
6. **Soft-delete pattern** — Products are never truly deleted; `isActive: false` hides them from queries
7. **Automatic timestamps** — Mongoose adds `createdAt` and `updatedAt` fields automatically

---

## Embedded Sub-Document: Supplier

```javascript title="models/product.js" linenums="14"
const supplierSchema = new mongoose.Schema(
  {
    name:    { type: String, trim: true },
    contact: { type: String, trim: true },
    country: { type: String, trim: true, default: "Sri Lanka" },
  },
  { _id: false }  // (1)!
);
```

1. **No separate `_id`** — embedded documents don't need their own ObjectId; they're stored inline within the parent

!!! question "Why Embed Instead of Reference?"

    === "Embedding (✅ Chosen)"

        - **Single query** returns all product + supplier data
        - No `$lookup` (join) required
        - Best for **1:1** or **1:few** relationships
        - Ideal for a POC with low-cardinality data

    === "Referencing (Alternative)"

        - Supplier stored in a separate `suppliers` collection
        - Product holds a `supplierId` reference
        - Requires `$lookup` for joined queries
        - Better for **many-to-many** relationships or when supplier data is shared/updated independently

---

## Virtual Fields

Virtuals are computed properties that are **not stored in the database** — they're calculated on the fly when a document is read.

```javascript title="models/product.js"
productSchema.virtual("stockStatus").get(function () {
  if (this.stock === 0)  return "out_of_stock";
  if (this.stock <= 5)   return "low_stock";
  if (this.stock <= 20)  return "limited";
  return "in_stock";
});

productSchema.virtual("priceFormatted").get(function () {
  return `$${this.price.toFixed(2)}`;
});
```

| Virtual          | Input          | Output Example                                       |
| ---------------- | -------------- | ---------------------------------------------------- |
| `stockStatus`    | `stock` value  | `out_of_stock`, `low_stock`, `limited`, or `in_stock` |
| `priceFormatted` | `price` value  | `$1,999.00`                                           |

```mermaid
flowchart LR
    STOCK["stock value"] --> C0{"= 0?"}
    C0 -- Yes --> OOS["out_of_stock 🔴"]
    C0 -- No --> C5{"≤ 5?"}
    C5 -- Yes --> LOW["low_stock 🟡"]
    C5 -- No --> C20{"≤ 20?"}
    C20 -- Yes --> LIM["limited 🟠"]
    C20 -- No --> IN["in_stock 🟢"]
```

---

## Middleware Hooks

Mongoose middleware intercepts operations at specific lifecycle points.

### Pre-Save Hook

Runs **before** every `document.save()` call:

```javascript title="models/product.js"
productSchema.pre("save", function (next) {
  // Auto-generate SKU if not provided
  if (!this.sku) {
    const prefix    = this.category.substring(0, 3).toUpperCase(); // (1)!
    const timestamp = Date.now().toString(36).toUpperCase();       // (2)!
    this.sku = `${prefix}-${timestamp}`;
  }

  // Normalize tags to lowercase
  this.tags = this.tags.map((t) => t.toLowerCase().trim());       // (3)!
  next();
});
```

1. First 3 characters of the category, uppercased → `"Electronics"` becomes `"ELE"`
2. Current timestamp in base-36 → compact, readable alphanumeric string
3. Ensures tag consistency: `"Cloud"`, `"CLOUD"`, `"cloud"` all become `"cloud"`

### Post-Save Hook

Runs **after** a successful save:

```javascript title="models/product.js"
productSchema.post("save", function (doc) {
  console.log(`📦 Product saved: [${doc.sku}] ${doc.name}`);
});
```

---

## Static Methods

Called on the **Model** (e.g., `Product.search(...)`), not on individual documents.

### `Product.search(query, limit)`

Full-text search using MongoDB's `$text` operator:

```javascript title="models/product.js"
productSchema.statics.search = function (query, limit = 10) {
  return this.find(
    { $text: { $search: query }, isActive: true },
    { score: { $meta: "textScore" } }           // (1)!
  )
    .sort({ score: { $meta: "textScore" } })    // (2)!
    .limit(limit);
};
```

1. **Project the relevance score** — MongoDB calculates how well each document matches the search terms
2. **Sort by relevance** — highest-scoring documents appear first

### `Product.getStats()`

Aggregation pipeline for category-level analytics:

```javascript title="models/product.js"
productSchema.statics.getStats = function () {
  return this.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id:        "$category",
        count:      { $sum: 1 },
        totalStock: { $sum: "$stock" },
        avgPrice:   { $avg: "$price" },
        maxPrice:   { $max: "$price" },
        minPrice:   { $min: "$price" },
      },
    },
    { $sort: { count: -1 } },
    {
      $project: {
        category:   "$_id",
        count:      1,
        totalStock: 1,
        avgPrice:   { $round: ["$avgPrice", 2] },
        maxPrice:   1,
        minPrice:   1,
        _id:        0,
      },
    },
  ]);
};
```

---

## Instance Methods

Called on individual **documents** (e.g., `product.softDelete()`).

### `product.softDelete()`

Implements the **soft-delete pattern** — marks a product as inactive instead of removing it from the database:

```javascript title="models/product.js"
productSchema.methods.softDelete = function () {
  this.isActive = false;
  return this.save();
};
```

!!! tip "Soft Delete vs. Hard Delete"
    The API's `DELETE /api/products/:id` endpoint performs a **hard delete** (`findByIdAndDelete`). The `softDelete()` instance method is available for application code that needs to hide products without destroying data — useful for audit trails or undo functionality.
