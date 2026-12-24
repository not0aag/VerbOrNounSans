import express from "express";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { findRepoRoot, loadLexicon } from "./lexicon.js";

const root = findRepoRoot();

export function createApp(options: { staticDir?: string } = {}) {
  const app = express();
  const lexicon = loadLexicon();

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, words: lexicon.count });
  });

  app.get("/api/words", (req, res) => {
    const level = Number(req.query.level);
    if (Number.isInteger(level) && level > 0) {
      const words = lexicon.words.filter((word) => word.level === level);
      res.json({ ...lexicon, words, count: words.length });
      return;
    }
    res.json(lexicon);
  });

  const staticDir = options.staticDir ?? (existsSync(join(root, "dist")) ? join(root, "dist") : join(root, "public"));
  app.use(express.static(staticDir));
  app.use("/assets", express.static(join(root, "public", "assets")));
  app.use("/data", express.static(join(root, "data")));

  app.use((req, res) => {
    if (req.path.startsWith("/api/")) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    const index = join(staticDir, "index.html");
    if (existsSync(index)) {
      res.sendFile(index);
      return;
    }
    res.status(404).send("Build the client with npm run build, or use npm run dev.");
  });

  return app;
}
