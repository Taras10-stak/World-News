import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import morgan from "morgan";
import { unianRouter } from "./routes/unian.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: "http://localhost:5173", credentials: true }));
app.use(express.json());
app.use(morgan("dev"));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "api", timestamp: new Date().toISOString() });
});

app.use("/api/unian", unianRouter);

// 404
app.use((req, res) => res.status(404).json({ error: "Not found" }));

app.listen(PORT, () => console.log(`API listening on http://localhost:${PORT}`));
