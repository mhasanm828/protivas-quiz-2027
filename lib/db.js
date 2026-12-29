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
