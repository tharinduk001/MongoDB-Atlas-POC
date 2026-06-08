/**
 * server.js
 * MongoDB Atlas POC — Main Application Entry Point
 *
 * Demonstrates:
 *  - Express REST API setup
 *  - MongoDB Atlas connection via Mongoose
 *  - Serving a static dashboard UI
 *  - Health check endpoint with Atlas connection status
 */

require("dotenv").config();

const express      = require("express");
const cors         = require("cors");
const morgan       = require("morgan");
const path         = require("path");
const connectDB    = require("./config/database");
const productRoutes = require("./routes/products");
const errorHandler  = require("./middleware/errorHandler");

// ─── App Setup ───────────────────────────────────────────────────────────────
const app  = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));

// ─── Static Files (Dashboard UI) ─────────────────────────────────────────────
app.use(express.static(path.join(__dirname, "public")));

// ─── Health Check ────────────────────────────────────────────────────────────
app.get("/health", (req, res) => {
  const mongoose = require("mongoose");
  const stateMap = { 0: "disconnected", 1: "connected", 2: "connecting", 3: "disconnecting" };
  const dbState  = stateMap[mongoose.connection.readyState] || "unknown";

  res.json({
    status:    dbState === "connected" ? "healthy" : "degraded",
    timestamp: new Date().toISOString(),
    service:   "MongoDB Atlas POC",
    database: {
      status:  dbState,
      host:    mongoose.connection.host || "N/A",
      name:    mongoose.connection.name || "N/A",
    },
    node:     process.version,
    uptime:   `${Math.floor(process.uptime())}s`,
  });
});

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use("/api/products", productRoutes);

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.path} not found`,
  });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use(errorHandler);

// ─── Boot Sequence ────────────────────────────────────────────────────────────
const startServer = async () => {
  // 1. Connect to MongoDB Atlas first
  await connectDB();

  // 2. Start HTTP server
  app.listen(PORT, () => {
    console.log("");
    console.log("─────────────────────────────────────────────────");
    console.log(`🚀 Server running on   http://localhost:${PORT}`);
    console.log(`📋 Dashboard UI:       http://localhost:${PORT}`);
    console.log(`🔍 Health check:       http://localhost:${PORT}/health`);
    console.log(`📡 Products API:       http://localhost:${PORT}/api/products`);
    console.log("─────────────────────────────────────────────────");
    console.log("");
  });
};

startServer();
