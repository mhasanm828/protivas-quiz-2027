import { MongoClient } from "mongodb";

let clientPromise;
export async function registrations() {
  if (!process.env.MONGODB_URI) return null;
  if (!clientPromise) clientPromise = new MongoClient(process.env.MONGODB_URI).connect();
  const client = await clientPromise;
  return client.db("protivas_quiz").collection("registrations");
}
