import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";

const app = express();
const prisma = new PrismaClient();

const PORT = process.env.PORT || 3000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, "..");

const allowedKeys = [
  "accounts",
  "transactions",
  "cards",
  "checks",
  "inventory",
  "purchaseInvoices",
  "salesInvoices",
  "expenses"
];

const emptyPayload = () =>
  Object.fromEntries(allowedKeys.map(key => [key, []]));

app.use(express.json({ limit: "20mb" }));

app.get("/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ ok: true, service: "prisma-postgres" });
  } catch {
    res.status(500).json({ ok: false, error: "Database unavailable" });
  }
});

app.get("/api/state", async (req, res) => {
  try {
    const row = await prisma.appState.findUnique({
      where: { id: "main" }
    });

    res.set("Cache-Control", "no-store");
    res.json({
      payload: row?.payload || emptyPayload(),
      updated_at: row?.updatedAt || null
    });
  } catch {
    res.status(500).json({ error: "Database error" });
  }
});

app.put("/api/state", async (req, res) => {
  try {
    const input = req.body;

    if (
      !input ||
      !input.payload ||
      typeof input.payload !== "object" ||
      Array.isArray(input.payload)
    ) {
      return res.status(400).json({ error: "Invalid payload" });
    }

    const payload = emptyPayload();

    for (const key of allowedKeys) {
      payload[key] = Array.isArray(input.payload[key])
        ? input.payload[key]
        : [];
    }

    if (JSON.stringify(payload).length > 20000000) {
      return res.status(413).json({ error: "Payload too large" });
    }

    const row = await prisma.appState.upsert({
      where: { id: "main" },
      create: { id: "main", payload },
      update: { payload }
    });

    res.json({ ok: true, updated_at: row.updatedAt });
  } catch {
    res.status(500).json({ error: "Database error" });
  }
});

// نمایش خود سایت
app.use(express.static(publicDir));

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
