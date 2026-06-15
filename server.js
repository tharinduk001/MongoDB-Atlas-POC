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

const express = require("express");
const cors = require("cors");
const path = require("path");
const mongoose = require("mongoose");
const connectDB = require("./config/database");
const productRoutes = require("./routes/products");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json()); // Removed 10mb limit for simplicity
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

// Simple Health Check
app.get("/health", (req, res) => {
  const isConnected = mongoose.connection.readyState === 1;
  res.json({
    status: isConnected ? "healthy" : "disconnected",
    database: {
      status: isConnected ? "connected" : "disconnected"
    }
  });
});

// API Routes
app.use("/api/products", productRoutes);

// Connect to Database and Start Server
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
});
