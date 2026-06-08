/**
 * config/database.js
 * MongoDB Atlas connection configuration using Mongoose
 * Demonstrates: connection options, retry logic, event listeners
 */

const mongoose = require("mongoose");

// ─── Connection Options ──────────────────────────────────────────────────────
// These are the recommended options for Atlas connections
const MONGOOSE_OPTIONS = {
  // Atlas requires these for stable connections
  serverSelectionTimeoutMS: 5000,  // Fail fast if Atlas unreachable
  socketTimeoutMS: 45000,          // Close sockets after 45s of inactivity
  maxPoolSize: 10,                 // Maintain up to 10 socket connections
  minPoolSize: 2,                  // Keep minimum 2 connections open
  retryWrites: true,               // Atlas-recommended: retry failed writes
  w: "majority",                   // Write concern: majority of replica nodes
};

// ─── Connect Function ────────────────────────────────────────────────────────
const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.error("❌ MONGODB_URI is not defined in environment variables");
    console.error("   Copy .env.example to .env and add your Atlas connection string");
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri, MONGOOSE_OPTIONS);

    // Extract cluster info from connection string for display
    const clusterHost = conn.connection.host;

    console.log("✅ MongoDB Atlas connected successfully");
    console.log(`📊 Cluster:  ${clusterHost}`);
    console.log(`🗄️  Database: ${conn.connection.name}`);
    console.log(`🔢 Pool:     max=${MONGOOSE_OPTIONS.maxPoolSize} connections`);

    return conn;
  } catch (error) {
    console.error("❌ MongoDB Atlas connection failed:");
    console.error(`   ${error.message}`);

    // Common error hints
    if (error.message.includes("authentication")) {
      console.error("   → Check your username/password in the connection string");
    } else if (error.message.includes("ECONNREFUSED") || error.message.includes("timeout")) {
      console.error("   → Check Network Access in Atlas — your IP may not be whitelisted");
    } else if (error.message.includes("ENOTFOUND")) {
      console.error("   → Check your cluster hostname in the connection string");
    }

    process.exit(1);
  }
};

// ─── Connection Event Listeners ──────────────────────────────────────────────
// These give visibility into the connection lifecycle

mongoose.connection.on("connected", () => {
  console.log("🟢 Mongoose: connected to Atlas");
});

mongoose.connection.on("disconnected", () => {
  console.log("🔴 Mongoose: disconnected from Atlas");
});

mongoose.connection.on("reconnected", () => {
  console.log("🟡 Mongoose: reconnected to Atlas");
});

mongoose.connection.on("error", (err) => {
  console.error("❌ Mongoose connection error:", err.message);
});

// ─── Graceful Shutdown ───────────────────────────────────────────────────────
// Close connection cleanly when the process is terminated
const gracefulShutdown = async (signal) => {
  console.log(`\n${signal} received — closing MongoDB Atlas connection...`);
  await mongoose.connection.close();
  console.log("✅ MongoDB connection closed. Goodbye!");
  process.exit(0);
};

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT",  () => gracefulShutdown("SIGINT"));

module.exports = connectDB;
