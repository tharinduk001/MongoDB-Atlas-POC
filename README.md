# MongoDB Atlas POC — Product Inventory System

> A simple, beginner-friendly Proof of Concept demonstrating MongoDB Atlas as a cloud database backend for a Product Inventory REST API, complete with a real-time dashboard UI.

---

## What This POC Demonstrates

This project is a **Proof of Concept** built for N-able to evaluate MongoDB Atlas as a managed cloud database solution. It implements a Product Inventory system that exercises the core capabilities of Atlas with a focus on simplicity.

| Capability              | How It's Demonstrated                                      |
| ----------------------- | ---------------------------------------------------------- |
| **Cloud Connectivity**  | `mongodb+srv://` connection to Atlas cluster               |
| **Schema Design**       | Simplified Mongoose schema definition                      |
| **Indexing**            | Text index, single-field indexes                           |
| **CRUD Operations**     | Full Create / Read / Update / Delete via REST API          |
| **Aggregation**         | `$group`, `$match`, `$project`, `$sort` pipelines          |
| **Full-Text Search**    | `$text` / `$search` with weighted relevance scoring        |
| **Pagination**          | Skip/limit pattern with total page calculation             |

---

## Technology Stack

| Layer           | Technology    | Version  | Purpose                           |
| --------------- | ------------- | -------- | --------------------------------- |
| **Runtime**     | Node.js       | ≥ 18.0.0 | JavaScript server runtime         |
| **Framework**   | Express.js    | 4.19.x   | HTTP server & routing             |
| **ODM**         | Mongoose      | 8.4.x    | Schema, validation, query builder |
| **Database**    | MongoDB Atlas | 7.x      | Cloud-managed NoSQL database      |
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
│   └── database.js            # MongoDB Atlas connection
│
├── models/
│   └── product.js             # Mongoose schema, indexes
│
├── routes/
│   └── products.js            # REST API (CRUD + search + aggregation)
│
├── scripts/
│   └── seed.js                # Database seeder with 10 sample products
│
├── public/
│   └── index.html             # Single-page dashboard UI (self-contained)
│
├── docs/                      # MkDocs documentation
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

Once started, open [http://localhost:3000](http://localhost:3000) for the dashboard, or hit the [health endpoint](http://localhost:3000/health) to verify the Atlas connection.
