const express = require("express");
const mongoose = require("mongoose");
const Product = require("../models/product");

const router = express.Router();

// GET /api/products/stats
// Aggregation pipeline — category breakdown with price & stock stats
router.get("/stats", async (req, res) => {
  try {
    // Aggregation logic moved here from model statics
    const stats = await Product.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: "$category",
          count: { $sum: 1 },
          totalStock: { $sum: "$stock" },
          avgPrice: { $avg: "$price" },
          maxPrice: { $max: "$price" },
          minPrice: { $min: "$price" },
        },
      },
      { $sort: { count: -1 } },
      {
        $project: {
          category: "$_id",
          count: 1,
          totalStock: 1,
          avgPrice: { $round: ["$avgPrice", 2] },
          maxPrice: 1,
          minPrice: 1,
          _id: 0,
        },
      },
    ]);

    // Overall summary
    const overall = await Product.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          totalStock: { $sum: "$stock" },
          totalValue: { $sum: { $multiply: ["$price", "$stock"] } },
          avgPrice: { $avg: "$price" },
        },
      },
      {
        $project: {
          _id: 0,
          totalProducts: 1,
          totalStock: 1,
          totalValue: { $round: ["$totalValue", 2] },
          avgPrice: { $round: ["$avgPrice", 2] },
        },
      },
    ]);

    res.json({
      success: true,
      data: {
        summary: overall[0] || {},
        byCategory: stats,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server Error", error: err.message });
  }
});

// GET /api/products/search?q=keyword
// Full-text search using Atlas text index
router.get("/search", async (req, res) => {
  try {
    const { q, limit = 10 } = req.query;

    if (!q || q.trim().length < 1) {
      return res.status(400).json({ success: false, message: "Search query 'q' is required" });
    }

    // Search logic moved here from model statics
    const products = await Product.find(
      { $text: { $search: q.trim() }, isActive: true },
      { score: { $meta: "textScore" } }
    )
      .sort({ score: { $meta: "textScore" } })
      .limit(parseInt(limit));

    res.json({
      success: true,
      query: q,
      count: products.length,
      data: products,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server Error", error: err.message });
  }
});

// GET /api/products
// List all products with filtering, sorting, and pagination
router.get("/", async (req, res) => {
  try {
    const {
      category,
      minPrice,
      maxPrice,
      inStock,
      page = 1,
      limit = 10,
      sort = "-createdAt",
    } = req.query;

    const filter = { isActive: true };

    if (category) filter.category = category;
    if (inStock === "true") filter.stock = { $gt: 0 };
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = parseFloat(minPrice);
      if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
    }

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const products = await Product.find(filter).sort(sort).skip(skip).limit(limitNum);
    const total = await Product.countDocuments(filter);

    res.json({
      success: true,
      count: products.length,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
      data: products,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server Error", error: err.message });
  }
});

// GET /api/products/:id
router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid product ID format" });
    }

    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    res.json({ success: true, data: product });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server Error", error: err.message });
  }
});

// POST /api/products
router.post("/", async (req, res) => {
  try {
    const productData = req.body;

    // Explicitly generate SKU if not provided (moved from model hook)
    if (!productData.sku && productData.category) {
      const prefix = productData.category.substring(0, 3).toUpperCase();
      const timestamp = Date.now().toString(36).toUpperCase();
      productData.sku = `${prefix}-${timestamp}`;
    }

    // Explicitly normalize tags (moved from model hook)
    if (productData.tags && Array.isArray(productData.tags)) {
      productData.tags = productData.tags.map(t => t.toLowerCase().trim());
    }

    const product = new Product(productData);
    const saved = await product.save();

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: saved,
    });
  } catch (err) {
    if (err.name === "ValidationError") {
      const errors = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: "Validation failed", errors });
    }
    if (err.code === 11000) {
      return res.status(409).json({ success: false, message: "SKU already exists" });
    }
    res.status(500).json({ success: false, message: "Server Error", error: err.message });
  }
});

// PUT /api/products/:id
router.put("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid product ID format" });
    }

    const productData = req.body;
    
    // Explicitly normalize tags on update
    if (productData.tags && Array.isArray(productData.tags)) {
      productData.tags = productData.tags.map(t => t.toLowerCase().trim());
    }

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: productData },
      { new: true, runValidators: true }
    );

    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    res.json({
      success: true,
      message: "Product updated successfully",
      data: product,
    });
  } catch (err) {
    if (err.name === "ValidationError") {
      const errors = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: "Validation failed", errors });
    }
    res.status(500).json({ success: false, message: "Server Error", error: err.message });
  }
});

// DELETE /api/products/:id
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid product ID format" });
    }

    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    res.json({
      success: true,
      message: `Product "${product.name}" deleted successfully`,
      data: { id: product._id, name: product.name },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server Error", error: err.message });
  }
});

module.exports = router;
