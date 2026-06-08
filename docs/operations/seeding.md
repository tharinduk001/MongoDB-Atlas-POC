---
title: Data Seeding
description: Seed script and sample product data for the MongoDB Atlas POC
---

# Data Seeding

The `scripts/seed.js` script populates the database with **10 sample products** spanning all categories.

---

## Running the Seed

```bash
npm run seed
```

!!! warning "Destructive Operation"
    The seed script **deletes all existing products** before inserting sample data. Only run this on development databases.

---

## Seed Flow

```mermaid
flowchart LR
    A["Connect to<br/>MongoDB Atlas"] --> B["deleteMany({})<br/>Clear all products"]
    B --> C["insertMany(10)<br/>Sample products"]
    C --> D["Log results<br/>& close connection"]
```

---

## Sample Products

The seed data covers all 8 product categories:

| Product                          | Category        | Price      | Stock |
| -------------------------------- | --------------- | ---------: | ----: |
| MongoDB Atlas M10 Cluster        | Cloud Services  |    $57.00  |   999 |
| MacBook Pro 14" M3 Pro           | Electronics     | $1,999.00  |    12 |
| Dell PowerEdge R750 Server       | Hardware        | $4,500.00  |     3 |
| Cisco Catalyst 9300 Switch       | Networking      | $3,200.00  |     8 |
| Windows Server 2022 Datacenter   | Software        | $6,155.00  |    50 |
| Fortinet FortiGate 60F           | Security        |   $895.00  |    15 |
| Samsung 970 EVO Plus 2TB NVMe    | Storage         |   $139.99  |    45 |
| AWS EC2 Reserved Instance (1yr)  | Cloud Services  | $1,200.00  |   500 |
| Logitech MX Keys Keyboard        | Electronics     |   $109.99  |    30 |
| Azure DevOps Professional License| Software        |    $30.00  |   200 |

---

## Seed Script Details

```javascript title="scripts/seed.js"
const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);  // (1)!
    console.log("✅ Connected to MongoDB Atlas");

    await Product.deleteMany({});                      // (2)!
    console.log("🗑️  Cleared existing products");

    const inserted = await Product.insertMany(          // (3)!
      SAMPLE_PRODUCTS
    );
    console.log(`✅ Inserted ${inserted.length} products`);

    inserted.forEach((p) => {
      console.log(`   → [${p.sku}] ${p.name} ($${p.price})`);
    });
  } catch (error) {
    console.error("❌ Seed failed:", error.message);
  } finally {
    await mongoose.connection.close();                  // (4)!
    process.exit(0);
  }
};
```

1. Connects directly using `mongoose.connect()` — doesn't use the application's `connectDB()` function
2. **Clears all data** — this is a full reset, not an upsert
3. `insertMany()` bypasses Mongoose middleware hooks (pre-save SKU generation won't run; SKUs may be auto-generated differently)
4. Always closes the connection and exits, even if an error occurs

!!! note "Middleware Note"
    `insertMany()` does **not** trigger Mongoose `pre('save')` hooks. This means:

    - SKU auto-generation may not run for seeded products
    - Tag normalization may not run

    If you need hooks to run, use individual `new Product(data).save()` calls instead of `insertMany()`.
