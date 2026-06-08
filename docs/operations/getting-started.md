---
title: Getting Started
description: Prerequisites, installation, and running the MongoDB Atlas POC
---

# Getting Started

## Prerequisites

<div class="grid cards" markdown>

-   :material-nodejs:{ .lg .middle } **Node.js ≥ 18.0.0**

    ---

    Download from [nodejs.org](https://nodejs.org)

    ```bash
    node --version  # v18.x.x or higher
    ```

-   :material-database:{ .lg .middle } **MongoDB Atlas Account**

    ---

    Free M0 cluster works. Sign up at [cloud.mongodb.com](https://cloud.mongodb.com)

-   :material-ip-network:{ .lg .middle } **IP Whitelist**

    ---

    Your IP must be added to Atlas → Network Access → IP Access List

</div>

---

## Installation

### 1. Clone & Install

```bash
git clone <repo-url>
cd mongodb-atlas-poc
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` with your Atlas connection string:

```dotenv title=".env"
# MongoDB Atlas Connection String
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<dbname>?retryWrites=true&w=majority

# Application Port
PORT=3000

# Environment
NODE_ENV=development
```

!!! warning "Connection String"
    Replace `<username>`, `<password>`, and `<cluster>` with your actual Atlas credentials. The password must be URL-encoded if it contains special characters.

### 3. Seed the Database (Optional)

```bash
npm run seed
```

This populates the database with 10 sample products across all categories.

### 4. Start the Server

=== "Development (with auto-reload)"

    ```bash
    npm run dev
    ```

    Uses Nodemon — automatically restarts on file changes.

=== "Production"

    ```bash
    npm start
    ```

    Standard `node server.js` start.

---

## Verify Installation

Once the server is running:

| Check              | URL                                         | Expected                  |
| ------------------ | ------------------------------------------- | ------------------------- |
| Dashboard UI       | [localhost:3000](http://localhost:3000)       | Product dashboard loads   |
| Health Check       | [localhost:3000/health](http://localhost:3000/health) | `"status": "healthy"` |
| Products API       | [localhost:3000/api/products](http://localhost:3000/api/products) | JSON product list |

!!! success "All Green?"
    If the health check returns `"status": "healthy"` and `"database.status": "connected"`, your Atlas connection is working correctly.

---

## Available Scripts

| Script       | Command           | Description                          |
| ------------ | ----------------- | ------------------------------------ |
| `dev`        | `npm run dev`     | Start with Nodemon (auto-reload)     |
| `start`      | `npm start`       | Start in production mode             |
| `seed`       | `npm run seed`    | Seed database with 10 sample products |

---

## Troubleshooting

??? question "Error: `MONGODB_URI is not defined`"
    You haven't created the `.env` file yet.

    ```bash
    cp .env.example .env
    # Then edit .env with your Atlas connection string
    ```

??? question "Error: `authentication failed`"
    Your Atlas username or password is incorrect.

    - Check your credentials in the `.env` file
    - Ensure the password is URL-encoded (e.g., `@` → `%40`)
    - Verify the database user exists in Atlas → Database Access

??? question "Error: `ECONNREFUSED` or `timeout`"
    Your IP address is not whitelisted in Atlas.

    1. Go to Atlas → Network Access → IP Access List
    2. Click **Add IP Address**
    3. Add your current IP or `0.0.0.0/0` for development (allows all IPs)

??? question "Error: `ENOTFOUND`"
    Your cluster hostname is incorrect.

    - Check the connection string in `.env`
    - Get the correct string from Atlas → Connect → Drivers → Node.js

??? question "Port 3000 already in use"
    Another process is using port 3000.

    Change the port in `.env`:

    ```dotenv
    PORT=3001
    ```
