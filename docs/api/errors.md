---
title: Error Handling
description: Multi-level error handling strategy with Mongoose and Express
---

# Error Handling

Errors are handled at **three levels** in the application, forming a cascading fallback:

```mermaid
flowchart TD
    ERR["Error occurs"] --> L1{"Level 1:<br/>Route Handler"}
    L1 -- "Handled locally" --> R1["Return specific<br/>error response"]
    L1 -- "next(err)" --> L2{"Level 2:<br/>Global Error Handler"}
    L2 -- "Known error type" --> R2["Return mapped<br/>error response"]
    L2 -- "Unknown" --> R3["500 Internal<br/>Server Error"]

    NOMATCH["No route matched"] --> L3["Level 3:<br/>404 Catch-All"]
    L3 --> R4["404 Route not found"]

    style L1 fill:#023430,stroke:#00ED64,color:#fff
    style L2 fill:#1a3a1a,stroke:#FFD93D,color:#fff
    style L3 fill:#3d0a0a,stroke:#FF6B6B,color:#fff
```

---

## Level 1 — Route Handler (Local)

Each route handler catches and formats domain-specific errors before they bubble up.

| Error Condition         | Status | Response                                     |
| ----------------------- | :----: | -------------------------------------------- |
| Validation failure      |  400   | `{ message: "Validation failed", errors: [...] }` |
| Invalid ObjectId format |  400   | `{ message: "Invalid product ID format" }`    |
| Product not found       |  404   | `{ message: "Product not found" }`            |
| Duplicate SKU           |  409   | `{ message: "SKU already exists" }`           |

```javascript title="routes/products.js — POST handler"
try {
  const product = new Product(req.body);
  const saved   = await product.save();
  res.status(201).json({ success: true, data: saved });
} catch (err) {
  // Mongoose validation error → 400
  if (err.name === "ValidationError") {                     // (1)!
    const errors = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors
    });
  }
  // MongoDB duplicate key → 409
  if (err.code === 11000) {                                 // (2)!
    return res.status(409).json({
      success: false,
      message: "SKU already exists"
    });
  }
  next(err);                                                // (3)!
}
```

1. Mongoose wraps field-level validation failures into a single `ValidationError` with nested error objects
2. MongoDB error code `11000` = duplicate key violation (the unique SKU index)
3. Anything not handled locally is passed to the global error handler

---

## Level 2 — Global Error Handler

The centralized error handler in `middleware/errorHandler.js` catches all errors passed via `next(err)`.

```javascript title="middleware/errorHandler.js"
const errorHandler = (err, req, res, next) => {
  console.error(`❌ [${new Date().toISOString()}] ${req.method} ${req.path}`);
  console.error(`   ${err.name}: ${err.message}`);

  let statusCode = err.statusCode || 500;
  let message    = err.message    || "Internal Server Error";

  // Mongoose CastError (invalid ObjectId)
  if (err.name === "CastError") {                           // (1)!
    statusCode = 400;
    message    = `Invalid ${err.path}: ${err.value}`;
  }

  // MongoDB duplicate key
  if (err.code === 11000) {                                 // (2)!
    statusCode = 409;
    const field = Object.keys(err.keyValue)[0];
    message    = `Duplicate value for field: ${field}`;
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === "development" && {         // (3)!
      stack: err.stack
    }),
  });
};
```

1. **CastError** — thrown when Mongoose can't cast a value to the expected type (e.g., an invalid ObjectId string)
2. **Duplicate key** — caught here as a safety net in case a route handler doesn't catch it locally
3. **Stack trace** — only included in development mode; hidden in production to avoid leaking internals

!!! danger "Stack Trace Exposure"
    The error handler conditionally includes `err.stack` based on `NODE_ENV`. In production, stack traces are **never** sent to the client, preventing information leakage about the application's internal structure.

---

## Level 3 — 404 Catch-All

Any request that doesn't match a defined route or static file falls through to the 404 handler:

```javascript title="server.js"
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.path} not found`,
  });
});
```

=== "Example"

    ```bash
    curl http://localhost:3000/api/nonexistent
    ```

    ```json
    {
      "success": false,
      "message": "Route GET /api/nonexistent not found"
    }
    ```

---

## Response Format

All API responses follow a consistent JSON structure:

=== "Success"

    ```json
    {
      "success": true,
      "message": "Optional success message",
      "data": { },
      "count": 10,
      "total": 25,
      "page": 1,
      "totalPages": 3
    }
    ```

=== "Error"

    ```json
    {
      "success": false,
      "message": "Human-readable error description",
      "errors": ["Field-level error 1", "Field-level error 2"],
      "stack": "Error: ... (development only)"
    }
    ```

!!! tip "Consistent `success` Flag"
    Every response includes a `success: true | false` boolean, making it easy for frontend code to branch without checking HTTP status codes:

    ```javascript
    const res = await fetch('/api/products');
    const data = await res.json();
    if (data.success) {
      // Handle data
    } else {
      // Handle error via data.message
    }
    ```
