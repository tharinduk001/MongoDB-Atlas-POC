/**
 * middleware/errorHandler.js
 * Global error handling middleware for Express
 * Catches all errors passed via next(err)
 */

const errorHandler = (err, req, res, next) => {
  // Log the error
  console.error(`❌ [${new Date().toISOString()}] ${req.method} ${req.path}`);
  console.error(`   ${err.name}: ${err.message}`);

  // Default error
  let statusCode = err.statusCode || 500;
  let message    = err.message    || "Internal Server Error";

  // Mongoose CastError (e.g., invalid ObjectId format)
  if (err.name === "CastError") {
    statusCode = 400;
    message    = `Invalid ${err.path}: ${err.value}`;
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue)[0];
    message    = `Duplicate value for field: ${field}`;
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};

module.exports = errorHandler;
