import express from "express";
import cors from "cors";
import { PrismaClient } from "@prisma/client";

const app = express();
const prisma = new PrismaClient();

const PORT = process.env.PORT || 3000;
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN;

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

app.use(cors({
  origin: ALLOWED_ORIGIN,
  methods: ["GET", "PUT", "OPTIONS"],
  allowedHeaders: ["Content-Type"]
}));

app.use(express.json({ limit: "20mb" }));

app.get("/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ ok: true, service: "prisma-postgres" });
  } catch (error) {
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
  } catch (error) {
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

    const serialized = JSON.stringify(payload);

    if (serialized.length > 20000000) {
      return res.status(413).json({ error: "Payload too large" });
    }

    const row = await prisma.appState.upsert({
      where: { id: "main" },
      create: { id: "main", payload },
      update: { payload }
    });

    res.json({
      ok: true,
      updated_at: row.updatedAt
    });
  } catch (error) {
    res.status(500).json({ error: "Database error" });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
