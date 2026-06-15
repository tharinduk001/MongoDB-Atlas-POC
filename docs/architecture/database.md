---
title: Database Architecture
description: MongoDB Atlas cluster topology and connection management
---

# Database Architecture

## Atlas Cluster Topology

The application connects to a **MongoDB Atlas** cloud cluster using the `mongodb+srv://` protocol.

```mermaid
flowchart LR
    subgraph App["Node.js Application"]
        POOL["Mongoose Connection"]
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
    B -- Yes --> D["mongoose.connect(uri)"]
    D --> E{"Connection<br/>result?"}
    E -- "✅ Success" --> F["Log cluster info<br/>Continue to server start"]
    E -- "Error" --> J["process.exit(1)"]

    style F fill:#023430,stroke:#00ED64,color:#fff
    style C fill:#3d0a0a,stroke:#FF6B6B,color:#fff
    style J fill:#3d0a0a,stroke:#FF6B6B,color:#fff
```

The simplified connection file uses standard defaults for Mongoose connections, making it easy for beginners to understand.

