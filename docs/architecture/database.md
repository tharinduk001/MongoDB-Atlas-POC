---
title: Database Architecture
description: MongoDB Atlas cluster topology, connection management, and pool configuration
---

# Database Architecture

## Atlas Cluster Topology

The application connects to a **MongoDB Atlas** cloud cluster using the `mongodb+srv://` protocol.

```mermaid
flowchart LR
    subgraph App["Node.js Application"]
        POOL["Connection Pool<br/>min: 2 — max: 10"]
    end

    subgraph Atlas["MongoDB Atlas Cluster (Replica Set)"]
        P["🟢 PRIMARY<br/>(Read + Write)"]
        S1["🔵 SECONDARY<br/>(Read Replica)"]
        S2["🔵 SECONDARY<br/>(Read Replica)"]
        P -- "replication" --> S1
        P -- "replication" --> S2
    end

    POOL -- "mongodb+srv:// (TLS)" --> P
```

!!! abstract "What Atlas Provides"

    | Feature                | Description                                                                    |
    | ---------------------- | ------------------------------------------------------------------------------ |
    | **Replica Set**        | Minimum 3-node set (1 Primary + 2 Secondaries) for high availability           |
    | **Automatic Failover** | If the primary goes down, a secondary is promoted within seconds               |
    | **TLS/SSL Encryption** | All data in transit is encrypted                                               |
    | **DNS Seed List**      | The `+srv` protocol auto-discovers all replica set members                     |

---

## Connection Management

The connection lifecycle is managed in `config/database.js`:

```mermaid
flowchart TD
    A["Read MONGODB_URI<br/>from .env"] --> B{"URI<br/>exists?"}
    B -- No --> C["❌ Log error<br/>process.exit(1)"]
    B -- Yes --> D["mongoose.connect(uri, options)"]
    D --> E{"Connection<br/>result?"}
    E -- "✅ Success" --> F["Log cluster info<br/>Continue to server start"]
    E -- "Auth error" --> G["Hint: Check username/password"]
    E -- "Timeout" --> H["Hint: Check Atlas IP whitelist"]
    E -- "ENOTFOUND" --> I["Hint: Check cluster hostname"]
    G & H & I --> J["process.exit(1)"]

    style F fill:#023430,stroke:#00ED64,color:#fff
    style C fill:#3d0a0a,stroke:#FF6B6B,color:#fff
    style J fill:#3d0a0a,stroke:#FF6B6B,color:#fff
```

!!! tip "Error Diagnostics"
    The connection function provides contextual hints based on the error type, helping developers quickly identify common Atlas configuration issues.

---

## Connection Pool Configuration

The connection pool is configured via Mongoose options in `config/database.js`:

```javascript title="config/database.js" linenums="11"
const MONGOOSE_OPTIONS = {
  serverSelectionTimeoutMS: 5000,   // (1)!
  socketTimeoutMS:          45000,  // (2)!
  maxPoolSize:              10,     // (3)!
  minPoolSize:              2,      // (4)!
  retryWrites:              true,   // (5)!
  w:                        "majority", // (6)!
};
```

1. **Fail fast** — timeout after 5s if Atlas is unreachable (default is 30s)
2. **Socket timeout** — close idle sockets after 45 seconds of inactivity
3. **Max connections** — sufficient for a POC; prevents overwhelming a free-tier (M0) cluster
4. **Warm pool** — keep 2 connections alive to avoid cold-start latency
5. **Retry writes** — Atlas-recommended; automatically retries transient write failures during failover
6. **Write concern** — write must be acknowledged by a majority of replica nodes before success

---

## Write Concern & Read Preference

```mermaid
flowchart LR
    subgraph Write["Write Path"]
        direction TB
        WA["Application writes"] --> WP["PRIMARY node"]
        WP --> WC{"w: 'majority'<br/>acknowledged?"}
        WC -- "Majority confirmed" --> WS["✅ Write success"]
        WC -- "Failure" --> WR["🔄 Retry (retryWrites)"]
    end

    subgraph Read["Read Path"]
        direction TB
        RA["Application reads"] --> RP["PRIMARY node<br/>(default preference)"]
        RP --> RS["Strong consistency<br/>always latest data"]
    end
```

!!! warning "Write Concern: `majority`"
    A write is confirmed **only after a majority** of replica set members have acknowledged it. This prevents data loss if the primary fails immediately after a write — at the cost of slightly higher write latency.

---

## Connection Event Listeners

The application registers Mongoose event listeners for full observability into the connection lifecycle:

| Event           | Emoji | Meaning                                                     |
| --------------- | :---: | ----------------------------------------------------------- |
| `connected`     |  🟢   | Successfully connected to Atlas                              |
| `disconnected`  |  🔴   | Connection lost (network issue, cluster maintenance)         |
| `reconnected`   |  🟡   | Driver automatically reconnected after a disconnect          |
| `error`         |  ❌   | A connection-level error occurred                            |

---

## Graceful Shutdown

The application handles `SIGTERM` and `SIGINT` signals to cleanly close database connections before exit:

```mermaid
flowchart LR
    SIG["SIGTERM / SIGINT<br/>received"] --> LOG["Log shutdown signal"]
    LOG --> CLOSE["mongoose.connection.close()"]
    CLOSE --> CONFIRM["✅ Log confirmation"]
    CONFIRM --> EXIT["process.exit(0)"]
```

!!! note "Why Graceful Shutdown Matters"
    Without graceful shutdown, active connections remain open as orphaned sockets in the Atlas connection pool. This can exhaust the pool limit (especially on free-tier M0 clusters with a 500-connection cap) if the application is restarted frequently during development.
