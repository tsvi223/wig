import { MongoClient, type Db, type ObjectId } from "mongodb";

export type UserRole = "owner" | "stylist" | "cashier";

export type UserDoc = {
  _id: ObjectId;
  salonId: ObjectId;
  email: string;
  passwordHash: string;
  name: string;
  role: UserRole;
  createdAt: Date;
};

export type SalonDoc = {
  _id: ObjectId;
  name: string;
  ownerId: ObjectId;
  rev: number;
  createdAt: Date;
  updatedAt: Date;
};

export type StoredDoc = {
  _id?: ObjectId;
  salonId: ObjectId;
  id: string;
  pos: number;
  [key: string]: unknown;
};

export const STATE_COLLECTIONS = [
  "customers",
  "wigs",
  "orders",
  "payments",
  "appointments",
  "giftCards",
  "savedCards",
  "activity",
] as const;

export type StateCollection = (typeof STATE_COLLECTIONS)[number];

export interface DbHandle {
  client: MongoClient;
  db: Db;
}

export async function connectDb(uri: string, dbName?: string): Promise<DbHandle> {
  const client = new MongoClient(uri, {
    // Do not turn `undefined` fields into `null` in MongoDB documents.
    ignoreUndefined: true,
    serverSelectionTimeoutMS: 8000,
  });
  await client.connect();
  const db = dbName ? client.db(dbName) : client.db();
  await ensureIndexes(db);
  return { client, db };
}

export async function ensureIndexes(db: Db): Promise<void> {
  await db.collection("users").createIndex({ email: 1 }, { unique: true, name: "users_email_unique" });
  await db.collection("users").createIndex({ salonId: 1 }, { name: "users_salon" });
  await db.collection("salons").createIndex({ ownerId: 1 }, { name: "salons_owner" });
  for (const name of STATE_COLLECTIONS) {
    await db
      .collection(name)
      .createIndex({ salonId: 1, id: 1 }, { unique: true, name: `${name}_salon_id_unique` });
    await db.collection(name).createIndex({ salonId: 1, pos: 1 }, { name: `${name}_salon_pos` });
  }
}
