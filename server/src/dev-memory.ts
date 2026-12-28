/**
 * Local development helper: starts an in-memory MongoDB (no local mongod needed),
 * loads demo data through the normal register flow, and serves the API.
 *
 *   npm run dev:memory
 */
import { MongoMemoryServer } from "mongodb-memory-server";
import { createApp } from "./app";
import { loadConfig } from "./config";
import { connectDb } from "./db";

async function main(): Promise<void> {
  const config = loadConfig();
  const mongo = await MongoMemoryServer.create();
  const { db, client } = await connectDb(mongo.getUri(), "sheitel-dev");
  const app = createApp({ db, config });

  const server = app.listen(config.port, () => {
    console.log(`In-memory MongoDB: ${mongo.getUri()}`);
    console.log(`Sheitel API listening on http://localhost:${config.port}`);
    console.log("Register an account from the app, or POST /api/auth/register");
  });

  const shutdown = async () => {
    server.close();
    await client.close().catch(() => undefined);
    await mongo.stop().catch(() => undefined);
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("Failed to start dev server:", err);
  process.exit(1);
});
