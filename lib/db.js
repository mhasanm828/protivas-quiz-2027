import { MongoClient } from "mongodb";

let clientPromise;
async function db() {
  if (!process.env.MONGODB_URI) return null;
  if (!clientPromise) clientPromise = new MongoClient(process.env.MONGODB_URI).connect();
  const client = await clientPromise;
  return client.db("protivas_quiz");
}
export async function registrations() {
  const d = await db();
  return d ? d.collection("registrations") : null;
}
export async function settings() {
  const d = await db();
  return d ? d.collection("settings") : null;
}

export async function verifyHistory() {
  const d = await db();
  return d ? d.collection("verify_history") : null;
}
export async function stats() {
  const d = await db();
  return d ? d.collection("stats") : null;
}
export async function bump(field) {
  try {
    const col = await stats();
    if (!col) return;
    const day = new Date().toISOString().slice(0, 10);
    await col.updateOne({ _id: "main" }, { $inc: { [field]: 1, [`daily.${day}.${field}`]: 1 } }, { upsert: true });
  } catch {}
}
