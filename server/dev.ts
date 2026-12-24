import { createServer as createViteServer } from "vite";
import { createApp } from "./app.js";

const port = Number(process.env.PORT) || 3000;

async function main() {
  const app = createApp({ staticDir: "public" });
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: "spa",
  });
  app.use(vite.middlewares);
  app.listen(port, () => {
    console.log(`Śabdaviveka dev server at http://localhost:${port}`);
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
