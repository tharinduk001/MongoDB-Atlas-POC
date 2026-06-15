---
title: System Overview
description: High-level architecture of the MongoDB Atlas POC application
---

# System Overview

## Architecture Diagram

The application follows a simple **three-tier architecture**: a browser-based frontend, a Node.js/Express API server, and a MongoDB Atlas cloud database.

```mermaid
flowchart TB
    subgraph Client["🖥️ Client (Browser)"]
        UI["public/index.html<br/>SPA Dashboard"]
        PV["Products View"]
        AV["Analytics View"]
        UI --> PV & AV
    end

    subgraph Server["⚙️ Express Server (server.js)"]
        MW["Middleware Pipeline<br/>cors → json → urlencoded"]
        RH["Route Handlers"]
        HE["/health"]
        PR["/api/products/**"]
        ST["express.static('public/')"]

        MW --> RH
        RH --> HE & PR & ST
    end

    subgraph ODM["🔶 Mongoose ODM"]
        SC["Schema definition"]
    end

    subgraph Atlas["☁️ MongoDB Atlas (Cloud)"]
        RS["Replica Set"]
        DB["Database: test / poc_db"]
        COL["Collection: products"]
        RS --> DB --> COL
    end

    PV & AV -- "fetch('/api/...')" --> MW
    PR --> SC
    SC -- "mongoose.connect()<br/>mongodb+srv:// (TLS)" --> RS
```

---

## Request / Response Lifecycle

Every API request follows this path through the application:

```mermaid
flowchart LR
    REQ([HTTP Request]) --> CORS
    CORS["CORS"] --> BP["Body Parser<br/>(JSON)"]
    BP --> STATIC{"Static file<br/>match?"}
    STATIC -- Yes --> FILE["Serve from public/"]
    STATIC -- No --> ROUTE{"Route<br/>match?"}
    ROUTE -- Yes --> HANDLER["Route Handler"]
    HANDLER --> MONGOOSE["Mongoose ODM<br/>→ MongoDB Atlas"]
    MONGOOSE --> RES([JSON Response])
```

---

## Middleware Pipeline

The Express middleware stack is applied in this order:

| Order | Middleware                       | Purpose                                       |
| :---: | -------------------------------- | --------------------------------------------- |
|   1   | `cors()`                         | Allow cross-origin requests                   |
|   2   | `express.json()`                 | Parse JSON request bodies                    |
|   3   | `express.urlencoded()`           | Parse form-encoded bodies                     |
|   4   | `express.static("public/")`     | Serve dashboard UI files                      |
|   5   | Route handlers                   | Business logic (CRUD, search, aggregation)    |

---

## Boot Sequence

```mermaid
flowchart TD
    A["1. Load .env variables"] --> B
    B["2. Import dependencies"] --> C
    C["3. Create Express app"] --> D
    D["4. Register middleware stack"] --> E
    E["5. Mount API routes"] --> G
    G["6. Connect to MongoDB Atlas<br/><code>await connectDB()</code>"] --> H
    H["7. Start HTTP server<br/><code>app.listen(PORT)</code>"]

    style G fill:#023430,stroke:#00ED64,color:#fff
    style H fill:#023430,stroke:#00ED64,color:#fff
```

