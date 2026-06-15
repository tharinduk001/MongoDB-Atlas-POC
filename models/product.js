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

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    description: {
      type: String,
      trim: true,
    },
    sku: {
      type: String,
      unique: true,
      sparse: true, 
    },
    tags: {
      type: [String],
      default: [],
    },
    supplierName: {
      type: String,
    },
    supplierCountry: {
      type: String,
      default: "Sri Lanka",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
productSchema.index({ name: "text", description: "text", tags: "text" });
productSchema.index({ category: 1 });
productSchema.index({ price: 1 });

// Virtual property for stock status
productSchema.virtual("stockStatus").get(function () {
  if (this.stock === 0) return "out_of_stock";
  if (this.stock <= 5) return "low_stock";
  if (this.stock <= 20) return "limited";
  return "in_stock";
});

module.exports = mongoose.model("Product", productSchema);
