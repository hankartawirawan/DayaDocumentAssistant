// backend/src/mongoClient.ts
import { MongoClient, Db } from "mongodb";
import "dotenv/config";

// Ambil URI dan nama database dari .env
const uri = process.env.MONGODB_URI;
if (!uri) {
  throw new Error("MONGODB_URI belum diset di .env");
}

const dbName = process.env.MONGODB_DB_NAME || "daya-brd";

let client: MongoClient | null = null;
let db: Db | null = null;

// Fungsi helper untuk ambil instance Db yang sudah connect
export async function getDb(): Promise<Db> {
  // Kalau sudah pernah connect, langsung pakai yang lama
  if (db) {
    return db;
  }

  if (!client) {
    // Di titik ini, uri pasti string (kalau tidak, sudah throw di atas)
    client = new MongoClient(uri as string);
  }

  // Connect ke MongoDB Atlas
  await client.connect();
  console.log("[MongoDB] Connected to Atlas");

  db = client.db(dbName);
  return db;
}
