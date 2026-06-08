---
title: Home
description: MongoDB Atlas POC — Product Inventory REST API with Dashboard
---

# MongoDB Atlas POC

<div class="grid cards" markdown>

-   :material-cloud-outline:{ .lg .middle } **Cloud-Native Database**

    ---

    Connected to MongoDB Atlas via `mongodb+srv://` with automatic failover, TLS encryption, and a managed replica set.

-   :material-api:{ .lg .middle } **Full REST API**

    ---

    Complete CRUD operations with filtering, pagination, sorting, full-text search, and aggregation analytics.

-   :material-monitor-dashboard:{ .lg .middle } **Live Dashboard**

    ---

    Single-page dashboard UI served from Express — product management, analytics, and query demos in one view.

-   :material-shield-check-outline:{ .lg .middle } **Production Patterns**

    ---

    Connection pooling, graceful shutdown, schema validation, error handling, and indexed queries — all demonstrated.

</div>

---

## What This POC Demonstrates

This project is a **Proof of Concept** built for N-able to evaluate MongoDB Atlas as a managed cloud database solution. It implements a Product Inventory system that exercises the core capabilities of Atlas.

| Capability              | How It's Demonstrated                                      |
| ----------------------- | ---------------------------------------------------------- |
| **Cloud Connectivity**  | `mongodb+srv://` connection to Atlas cluster               |
| **Schema Design**       | Mongoose schema with validation, enums, embedded documents |
| **Indexing**            | Text index, single-field indexes, compound indexes         |
| **CRUD Operations**     | Full Create / Read / Update / Delete via REST API          |
| **Aggregation**         | `$group`, `$match`, `$project`, `$sort` pipelines          |
| **Full-Text Search**    | `$text` / `$search` with weighted relevance scoring        |
| **Pagination**          | Skip/limit pattern with total page calculation             |
| **Connection Resilience** | Pool sizing, event listeners, graceful shutdown           |

---

## Technology Stack

| Layer           | Technology    | Version  | Purpose                           |
| --------------- | ------------- | -------- | --------------------------------- |
| **Runtime**     | Node.js       | ≥ 18.0.0 | JavaScript server runtime         |
| **Framework**   | Express.js    | 4.19.x   | HTTP server & routing             |
| **ODM**         | Mongoose      | 8.4.x    | Schema, validation, query builder |
| **Database**    | MongoDB Atlas | 7.x      | Cloud-managed NoSQL database      |
| **Logging**     | Morgan        | 1.10.x   | HTTP request logging              |
| **Security**    | CORS          | 2.8.x    | Cross-Origin Resource Sharing     |
| **Config**      | dotenv        | 16.4.x   | Environment variable management   |
| **Dev Tooling** | Nodemon       | 3.1.x    | Auto-restart on file changes      |
| **Frontend**    | Vanilla HTML/CSS/JS | —   | Single-page dashboard (no framework) |

---

## Project Structure

```text
mongodb-atlas-poc/
│
├── server.js                  # Application entry point & Express setup
│
├── config/
│   └── database.js            # MongoDB Atlas connection, pool, events
│
├── models/
│   └── product.js             # Mongoose schema, indexes, virtuals, hooks
│
├── routes/
│   └── products.js            # REST API (CRUD + search + aggregation)
│
├── middleware/
│   └── errorHandler.js        # Global Express error handler
│
├── scripts/
│   └── seed.js                # Database seeder with 10 sample products
│
├── public/
│   └── index.html             # Single-page dashboard UI (self-contained)
│
├── docs/                      # MkDocs documentation (you are here)
├── mkdocs.yml                 # MkDocs Material configuration
├── .env                       # Environment variables (git-ignored)
├── .env.example               # Template for required env vars
└── package.json               # Dependencies & npm scripts
```

---

## Quick Start

```bash
# Clone & install
git clone <repo-url> && cd mongodb-atlas-poc
npm install

# Configure Atlas connection
cp .env.example .env
# Edit .env with your connection string

# Seed sample data & run
npm run seed
npm run dev
```

!!! success "Server is running"
    Once started, open [http://localhost:3000](http://localhost:3000) for the dashboard, or hit the [health endpoint](http://localhost:3000/health) to verify the Atlas connection.
