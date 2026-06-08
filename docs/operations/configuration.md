---
title: Configuration
description: Environment variables and their impact on application behavior
---

# Configuration

All configuration is managed through environment variables loaded from a `.env` file via the `dotenv` package.

---

## Environment Variables

| Variable       | Required | Default       | Description                                |
| -------------- | :------: | ------------- | ------------------------------------------ |
| `MONGODB_URI`  |    ✅    | —             | MongoDB Atlas connection string             |
| `PORT`         |    ❌    | `3000`        | HTTP server listen port                     |
| `NODE_ENV`     |    ❌    | `development` | Application environment                    |

---

## Connection String Format

```dotenv
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<dbname>?retryWrites=true&w=majority
```

| Component     | Description                                       | Example                          |
| ------------- | ------------------------------------------------- | -------------------------------- |
| `<username>`  | Atlas database user                                | `pocuser`                        |
| `<password>`  | Database user password (URL-encoded)               | `MyP%40ssword`                   |
| `<cluster>`   | Atlas cluster hostname                             | `cluster0.u0dqsyt`              |
| `<dbname>`    | Target database name                               | `poc_db`                         |

!!! tip "Finding Your Connection String"
    1. Log in to [Atlas Console](https://cloud.mongodb.com)
    2. Click **Connect** on your cluster
    3. Choose **Drivers** → **Node.js**
    4. Copy the connection string and replace `<password>` with your actual password

---

## Environment Impact

The `NODE_ENV` variable affects multiple behaviors across the application:

| Feature                  | `development`                       | `production`                            |
| ------------------------ | ----------------------------------- | --------------------------------------- |
| **Morgan log format**    | `dev` — concise single-line         | `combined` — full Apache-style log       |
| **Error stack traces**   | Included in API error responses     | Hidden from API responses               |
| **Console output**       | Verbose with emojis                 | Same (no change in this POC)            |

---

## Example `.env` File

```dotenv title=".env.example"
# ─────────────────────────────────────────────────
#  MongoDB Atlas POC — Environment Configuration
# ─────────────────────────────────────────────────

# MongoDB Atlas Connection String
MONGODB_URI=mongodb+srv://pocuser:password@cluster0.u0dqsyt.mongodb.net/?appName=Cluster0

# Application Port
PORT=3000

# Environment (development | production)
NODE_ENV=development
```

!!! danger "Never Commit `.env`"
    The `.env` file contains credentials and should **never** be committed to version control. It is already included in `.gitignore`. Use `.env.example` as a safe template to share with team members.
