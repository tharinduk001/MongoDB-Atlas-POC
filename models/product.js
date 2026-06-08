/**
 * models/product.js
 * Mongoose schema demonstrating:
 *   - Schema design with validation
 *   - Indexes (single, compound, text) for Atlas performance
 *   - Virtual fields
 *   - Pre/post middleware hooks
 *   - Instance and static methods
 */

const mongoose = require("mongoose");

// ─── Sub-schema: Supplier ────────────────────────────────────────────────────
const supplierSchema = new mongoose.Schema(
  {
    name:    { type: String, trim: true },
    contact: { type: String, trim: true },
    country: { type: String, trim: true, default: "Sri Lanka" },
  },
  { _id: false } // Embedded doc — no separate _id
);

// ─── Main Product Schema ─────────────────────────────────────────────────────
const productSchema = new mongoose.Schema(
  {
    // ── Core Fields ──
    name: {
      type:     String,
      required: [true, "Product name is required"],
      trim:     true,
      minlength: [2,  "Name must be at least 2 characters"],
      maxlength: [100,"Name cannot exceed 100 characters"],
    },

    category: {
      type:     String,
      required: [true, "Category is required"],
      trim:     true,
      enum: {
        values: [
          "Electronics",
          "Software",
          "Hardware",
          "Cloud Services",
          "Networking",
          "Storage",
          "Security",
          "Other",
        ],
        message: "{VALUE} is not a valid category",
      },
    },

    price: {
      type:    Number,
      required:[true, "Price is required"],
      min:     [0, "Price cannot be negative"],
    },

    stock: {
      type:    Number,
      required:[true, "Stock quantity is required"],
      min:     [0, "Stock cannot be negative"],
      default: 0,
    },

    description: {
      type:    String,
      trim:    true,
      maxlength:[500, "Description cannot exceed 500 characters"],
    },

    sku: {
      type:   String,
      trim:   true,
      unique: true,
      sparse: true, // allow multiple docs without sku (null values)
    },

    tags: {
      type:    [String],
      default: [],
    },

    supplier:  supplierSchema,

    isActive: {
      type:    Boolean,
      default: true,
    },

    rating: {
      type:    Number,
      min:     0,
      max:     5,
      default: 0,
    },
  },
  {
    // ── Schema Options ──
    timestamps:  true,          // Adds createdAt + updatedAt automatically
    toJSON:      { virtuals: true },  // Include virtuals in JSON output
    toObject:    { virtuals: true },
  }
);

// ─── Indexes ─────────────────────────────────────────────────────────────────
// Atlas uses these to speed up queries — visible in Atlas UI → Indexes tab

// Text index for full-text search across name, description, and tags
productSchema.index(
  { name: "text", description: "text", tags: "text" },
  { name: "text_search_index", weights: { name: 3, description: 2, tags: 1 } }
);

// Single-field indexes for common filter queries
productSchema.index({ category: 1 },               { name: "category_idx" });
productSchema.index({ isActive: 1 },               { name: "isActive_idx" });
productSchema.index({ price: 1 },                  { name: "price_idx" });

// Compound index for category + price range queries
productSchema.index({ category: 1, price: 1 },     { name: "category_price_idx" });

// ─── Virtuals ────────────────────────────────────────────────────────────────
// Computed fields — not stored in DB, calculated on read

productSchema.virtual("stockStatus").get(function () {
  if (this.stock === 0)   return "out_of_stock";
  if (this.stock <= 5)    return "low_stock";
  if (this.stock <= 20)   return "limited";
  return "in_stock";
});

productSchema.virtual("priceFormatted").get(function () {
  return `$${this.price.toFixed(2)}`;
});

// ─── Middleware Hooks ────────────────────────────────────────────────────────

// Pre-save: Auto-generate SKU if not provided
productSchema.pre("save", function (next) {
  if (!this.sku) {
    const prefix   = this.category.substring(0, 3).toUpperCase();
    const timestamp = Date.now().toString(36).toUpperCase();
    this.sku = `${prefix}-${timestamp}`;
  }
  // Normalize tags to lowercase
  this.tags = this.tags.map((t) => t.toLowerCase().trim());
  next();
});

// Post-save: Log the operation
productSchema.post("save", function (doc) {
  console.log(`📦 Product saved: [${doc.sku}] ${doc.name}`);
});

// ─── Static Methods (called on the Model) ────────────────────────────────────

// Full-text search
productSchema.statics.search = function (query, limit = 10) {
  return this.find(
    { $text: { $search: query }, isActive: true },
    { score: { $meta: "textScore" } }
  )
    .sort({ score: { $meta: "textScore" } })
    .limit(limit);
};

// Aggregation: Stats by category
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

// ─── Instance Methods (called on a document) ─────────────────────────────────

// Soft-delete (mark inactive instead of removing)
productSchema.methods.softDelete = function () {
  this.isActive = false;
  return this.save();
};

// ─── Model Export ────────────────────────────────────────────────────────────
module.exports = mongoose.model("Product", productSchema);
