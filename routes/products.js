/**
 * routes/products.js
 * Complete CRUD REST API for Products
 * Demonstrates: Create, Read, Update, Delete, Search, Aggregation, Pagination
 */

const express  = require("express");
const mongoose = require("mongoose");
const Product  = require("../models/product");

const router = express.Router();

// ─── Helper: Validate MongoDB ObjectId ───────────────────────────────────────
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/products/stats
// Aggregation pipeline — category breakdown with price & stock stats
// NOTE: Must come before /:id to avoid "stats" being matched as an ID
// ─────────────────────────────────────────────────────────────────────────────
router.get("/stats", async (req, res, next) => {
  try {
    const stats = await Product.getStats();

    // Overall summary
    const overall = await Product.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id:          null,
          totalProducts:{ $sum: 1 },
          totalStock:   { $sum: "$stock" },
          totalValue:   { $sum: { $multiply: ["$price", "$stock"] } },
          avgPrice:     { $avg: "$price" },
        },
      },
      {
        $project: {
          _id:           0,
          totalProducts: 1,
          totalStock:    1,
          totalValue:    { $round: ["$totalValue", 2] },
          avgPrice:      { $round: ["$avgPrice", 2] },
        },
      },
    ]);

    res.json({
      success: true,
      data: {
        summary:    overall[0] || {},
        byCategory: stats,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/products/search?q=keyword
// Full-text search using Atlas text index
// ─────────────────────────────────────────────────────────────────────────────
router.get("/search", async (req, res, next) => {
  try {
    const { q, limit = 10 } = req.query;

    if (!q || q.trim().length < 1) {
      return res.status(400).json({
        success: false,
        message: "Search query 'q' is required",
      });
    }

    const products = await Product.search(q.trim(), parseInt(limit));

    res.json({
      success: true,
      query:   q,
      count:   products.length,
      data:    products,
    });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/products
// List all products with filtering, sorting, and pagination
// Query params: category, minPrice, maxPrice, inStock, page, limit, sort
// ─────────────────────────────────────────────────────────────────────────────
router.get("/", async (req, res, next) => {
  try {
    const {
      category,
      minPrice,
      maxPrice,
      inStock,
      page   = 1,
      limit  = 10,
      sort   = "-createdAt",  // Default: newest first
    } = req.query;

    // ── Build Filter ──
    const filter = { isActive: true };

    if (category)               filter.category = category;
    if (inStock === "true")     filter.stock    = { $gt: 0 };
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = parseFloat(minPrice);
      if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
    }

    // ── Pagination ──
    const pageNum  = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
    const skip     = (pageNum - 1) * limitNum;

    // ── Execute Query ──
    const [products, total] = await Promise.all([
      Product.find(filter).sort(sort).skip(skip).limit(limitNum),
      Product.countDocuments(filter),
    ]);

    res.json({
      success:    true,
      count:      products.length,
      total,
      page:       pageNum,
      totalPages: Math.ceil(total / limitNum),
      data:       products,
    });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/products/:id
// Get a single product by MongoDB ObjectId
// ─────────────────────────────────────────────────────────────────────────────
router.get("/:id", async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid product ID format" });
    }

    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    res.json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/products
// CREATE a new product
// ─────────────────────────────────────────────────────────────────────────────
router.post("/", async (req, res, next) => {
  try {
    const product = new Product(req.body);
    const saved   = await product.save();

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      data:    saved,
    });
  } catch (err) {
    // Mongoose validation errors → 400
    if (err.name === "ValidationError") {
      const errors = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: "Validation failed", errors });
    }
    // Duplicate key (sku unique constraint)
    if (err.code === 11000) {
      return res.status(409).json({ success: false, message: "SKU already exists" });
    }
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PUT /api/products/:id
// UPDATE a product (partial update supported)
// ─────────────────────────────────────────────────────────────────────────────
router.put("/:id", async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid product ID format" });
    }

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      {
        new:          true,   // Return the updated document
        runValidators:true,   // Run schema validators on update
      }
    );

    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    res.json({
      success: true,
      message: "Product updated successfully",
      data:    product,
    });
  } catch (err) {
    if (err.name === "ValidationError") {
      const errors = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: "Validation failed", errors });
    }
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/products/:id
// DELETE a product (hard delete — removes from Atlas)
// ─────────────────────────────────────────────────────────────────────────────
router.delete("/:id", async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid product ID format" });
    }

    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    res.json({
      success: true,
      message: `Product "${product.name}" deleted successfully`,
      data:    { id: product._id, name: product.name },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
