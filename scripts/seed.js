const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const mongoose = require("mongoose");
const Product  = require("../models/product");

const SAMPLE_PRODUCTS = [
  {
    name:        "MongoDB Atlas M10 Cluster",
    category:    "Cloud Services",
    price:       57.00,
    stock:       999,
    description: "Dedicated cluster — 2GB RAM, 10GB storage, AWS us-east-1",
    tags:        ["mongodb", "cloud", "atlas", "database"],
    rating:      4.8,
  },
  {
    name:        "MacBook Pro 14\" M3 Pro",
    category:    "Electronics",
    price:       1999.00,
    stock:       12,
    description: "Apple M3 Pro chip, 18GB unified memory, 512GB SSD",
    tags:        ["apple", "laptop", "m3", "developer"],
    rating:      4.9,
    supplierName: "Apple Inc.", supplierCountry: "USA",
  },
  {
    name:        "Dell PowerEdge R750 Server",
    category:    "Hardware",
    price:       4500.00,
    stock:       3,
    description: "2x Intel Xeon Silver 4314, 128GB RAM, 4TB NVMe",
    tags:        ["server", "dell", "datacenter"],
    rating:      4.5,
    supplierName: "Dell Technologies", supplierCountry: "USA",
  },
  {
    name:        "Cisco Catalyst 9300 Switch",
    category:    "Networking",
    price:       3200.00,
    stock:       8,
    description: "48-port PoE+, 880W, DNA Advantage license",
    tags:        ["cisco", "switch", "network", "poe"],
    rating:      4.7,
  },
  {
    name:        "Windows Server 2022 Datacenter",
    category:    "Software",
    price:       6155.00,
    stock:       50,
    description: "16-core license, includes Hyper-V and unlimited VMs",
    tags:        ["microsoft", "windows", "server", "license"],
    rating:      4.3,
  },
  {
    name:        "Fortinet FortiGate 60F",
    category:    "Security",
    price:       895.00,
    stock:       15,
    description: "Next-gen firewall, 10Gbps throughput, SD-WAN ready",
    tags:        ["fortinet", "firewall", "security", "ngfw"],
    rating:      4.6,
    supplierName: "Fortinet", supplierCountry: "USA",
  },
  {
    name:        "Samsung 970 EVO Plus 2TB NVMe",
    category:    "Storage",
    price:       139.99,
    stock:       45,
    description: "PCIe Gen 3.0 x4, 3,500MB/s read, 3,300MB/s write",
    tags:        ["samsung", "nvme", "ssd", "storage"],
    rating:      4.8,
  },
  {
    name:        "AWS EC2 Reserved Instance (1yr)",
    category:    "Cloud Services",
    price:       1200.00,
    stock:       500,
    description: "t3.large, 2 vCPU, 8GB RAM — 1 year reserved, US-East",
    tags:        ["aws", "ec2", "cloud", "compute"],
    rating:      4.4,
  },
  {
    name:        "Logitech MX Keys Advanced Keyboard",
    category:    "Electronics",
    price:       109.99,
    stock:       30,
    description: "Wireless, backlit, multi-device, USB-C charging",
    tags:        ["logitech", "keyboard", "wireless", "peripheral"],
    rating:      4.6,
  },
  {
    name:        "Azure DevOps Professional License",
    category:    "Software",
    price:       30.00,
    stock:       200,
    description: "Per user/month — CI/CD, boards, repos, test plans",
    tags:        ["azure", "devops", "microsoft", "subscription"],
    rating:      4.5,
  },
];

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ Connected to MongoDB Atlas");

    // Clear existing data
    await Product.deleteMany({});
    console.log("🗑️  Cleared existing products");

    // Add SKU to sample products before inserting
    const productsWithSku = SAMPLE_PRODUCTS.map((p, index) => {
      const prefix = p.category.substring(0, 3).toUpperCase();
      const timestamp = (Date.now() + index).toString(36).toUpperCase();
      return { ...p, sku: `${prefix}-${timestamp}` };
    });

    // Insert sample data
    const inserted = await Product.insertMany(productsWithSku);
    console.log(`✅ Inserted ${inserted.length} sample products`);

    inserted.forEach((p) => {
      console.log(`   → [${p.sku}] ${p.name} ($${p.price})`);
    });

    console.log("\n🌱 Database seeded successfully!");
  } catch (error) {
    console.error("❌ Seed failed:", error.message);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
};

seed();
