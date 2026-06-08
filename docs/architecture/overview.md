---
title: System Overview
description: High-level architecture of the MongoDB Atlas POC application
---

# System Overview

## Architecture Diagram

The application follows a classic **three-tier architecture**: a browser-based frontend, a Node.js/Express API server, and a MongoDB Atlas cloud database.

```mermaid
flowchart TB
    subgraph Client["🖥️ Client (Browser)"]
        UI["public/index.html<br/>SPA Dashboard"]
        PV["Products View"]
        AV["Analytics View"]
        QV["Query Demo View"]
        UI --> PV & AV & QV
    end

    subgraph Server["⚙️ Express Server (server.js)"]
        MW["Middleware Pipeline<br/>cors → json → urlencoded → morgan"]
        RH["Route Handlers"]
        HE["/health"]
        PR["/api/products/**"]
        ST["express.static('public/')"]
        E404["404 Handler"]
        ERR["errorHandler Middleware"]

        MW --> RH
        RH --> HE & PR & ST & E404
        E404 --> ERR
        PR --> ERR
    end

    subgraph ODM["🔶 Mongoose ODM"]
        SC["Schema + Validation"]
        IX["Indexes"]
        HK["Hooks + Methods"]
    end

    subgraph Atlas["☁️ MongoDB Atlas (Cloud)"]
        RS["Replica Set"]
        P["PRIMARY (R/W)"]
        S1["SECONDARY"]
        S2["SECONDARY"]
        RS --> P & S1 & S2

        DB["Database: test / poc_db"]
        COL["Collection: products"]
        DB --> COL
    end

    PV & AV & QV -- "fetch('/api/...')" --> MW
    PR --> SC
    SC --> IX & HK
    HK -- "mongoose.connect()<br/>mongodb+srv:// (TLS)" --> RS
    COL -.- RS
```

---

## Request / Response Lifecycle

Every API request follows this path through the application:

```mermaid
flowchart LR
    REQ([HTTP Request]) --> CORS
    CORS["CORS"] --> BP["Body Parser<br/>(JSON, 10MB limit)"]
    BP --> MO["Morgan Logger"]
    MO --> STATIC{"Static file<br/>match?"}
    STATIC -- Yes --> FILE["Serve from public/"]
    STATIC -- No --> ROUTE{"Route<br/>match?"}
    ROUTE -- Yes --> HANDLER["Route Handler"]
    ROUTE -- No --> N404["404 JSON"]
    HANDLER --> MONGOOSE["Mongoose ODM<br/>→ MongoDB Atlas"]
    MONGOOSE --> RES([JSON Response])
    HANDLER -- "next(err)" --> ERRH["Error Handler"]
    ERRH --> RES
    N404 --> RES
```

---

## Middleware Pipeline

The Express middleware stack is applied in this exact order:

| Order | Middleware                       | Purpose                                       |
| :---: | -------------------------------- | --------------------------------------------- |
|   1   | `cors()`                         | Allow cross-origin requests                   |
|   2   | `express.json({ limit: "10mb" })` | Parse JSON request bodies                    |
|   3   | `express.urlencoded()`           | Parse form-encoded bodies                     |
|   4   | `morgan("dev" \| "combined")`   | HTTP request logging                          |
|   5   | `express.static("public/")`     | Serve dashboard UI files                      |
|   6   | Route handlers                   | Business logic (CRUD, search, aggregation)    |
|   7   | 404 handler                      | Catch unmatched routes                        |
|   8   | `errorHandler`                   | Catch all errors from `next(err)`             |

!!! info "Morgan Log Format"

    === "Development"

        ```text
        GET /api/products 200 12.345 ms
        ```

    === "Production"

        Full Apache-style combined log with IP address, user-agent, referrer, etc.

---

## Boot Sequence

```mermaid
flowchart TD
    A["1. Load .env variables<br/><code>require('dotenv').config()</code>"] --> B
    B["2. Import dependencies<br/>express, cors, morgan, mongoose"] --> C
    C["3. Create Express app<br/><code>const app = express()</code>"] --> D
    D["4. Register middleware stack"] --> E
    E["5. Mount API routes<br/><code>/api/products</code>"] --> F
    F["6. Register 404 + error handlers"] --> G
    G["7. Connect to MongoDB Atlas<br/><code>await connectDB()</code>"] --> H
    H["8. Start HTTP server<br/><code>app.listen(PORT)</code>"]

    style G fill:#023430,stroke:#00ED64,color:#fff
    style H fill:#023430,stroke:#00ED64,color:#fff
```

!!! success "Console Output on Startup"

    ```text
    ─────────────────────────────────────────────────
    🚀 Server running on   http://localhost:3000
    📋 Dashboard UI:       http://localhost:3000
    🔍 Health check:       http://localhost:3000/health
    📡 Products API:       http://localhost:3000/api/products
    ─────────────────────────────────────────────────
    ```
