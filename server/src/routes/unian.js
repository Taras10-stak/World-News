import { Router } from "express";
import { fetchList, searchSmart, RUBRICS } from "../providers/unian.js";

export const unianRouter = Router();

unianRouter.get("/list", async (req, res) => {
  try {
    const rubric = String(req.query.rubric || "world");
    const page = parseInt(String(req.query.page || "1"), 10);
    if (!RUBRICS[rubric]) return res.status(400).json({ error: "Unknown rubric" });
    const data = await fetchList({ rubric, page });
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// /api/unian/search?q=ключі&rubric=world&pages=2
unianRouter.get("/search", async (req, res) => {
  try {
    const q = String(req.query.q || "");
    const rubric = req.query.rubric ? String(req.query.rubric) : null;
    const pages = parseInt(String(req.query.pages || "2"), 10);
    const data = await searchSmart({ q, rubric, pages, limit: 60 });
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});
