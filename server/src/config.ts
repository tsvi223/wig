export interface AppConfig {
  mongoUri: string;
  dbName?: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  corsOrigins: string[];
  port: number;
  isProduction: boolean;
}

const DEV_SECRET = "dev-insecure-secret-change-me-in-production-0123456789";

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const isProduction = env.NODE_ENV === "production";
  const jwtSecret = env.JWT_SECRET?.trim() || (isProduction ? "" : DEV_SECRET);
  if (!jwtSecret) {
    throw new Error("JWT_SECRET is required in production");
  }
  if (isProduction && jwtSecret.length < 24) {
    throw new Error("JWT_SECRET must be at least 24 characters in production");
  }
  const mongoUri = env.MONGODB_URI?.trim() || (isProduction ? "" : "mongodb://127.0.0.1:27017/sheitel");
  if (!mongoUri) {
    throw new Error("MONGODB_URI is required in production");
  }
  const origins = (env.CORS_ORIGINS ?? "http://localhost:5173,http://localhost:4173,https://tsvi223.github.io")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  return {
    mongoUri,
    dbName: env.MONGODB_DB?.trim() || undefined,
    jwtSecret,
    jwtExpiresIn: env.JWT_EXPIRES_IN?.trim() || "30d",
    corsOrigins: origins,
    port: Number(env.PORT) || 4000,
    isProduction,
  };
}
