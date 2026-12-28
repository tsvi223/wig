import "dotenv/config";
import { createApp } from "./app";
import { loadConfig } from "./config";
import { connectDb } from "./db";

async function main(): Promise<void> {
  const config = loadConfig();
  const { db, client } = await connectDb(config.mongoUri, config.dbName);
  const app = createApp({ db, config });

  const server = app.listen(config.port, () => {
    console.log(`Sheitel API listening on http://localhost:${config.port}`);
  });

  const shutdown = (signal: string) => {
    console.log(`\n${signal} received — shutting down`);
    server.close(() => {
      client
        .close()
        .catch(() => undefined)
        .finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main().catch((err) => {
  console.error("Failed to start Sheitel API:", err);
  process.exit(1);
});
