import { NextResponse } from "next/server";
import { settings } from "../../../lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const col = await settings();
    if (!col) return NextResponse.json({ groupLink: "" });
    const doc = await col.findOne({ _id: "main" });
    return NextResponse.json({ groupLink: doc?.groupLink || "" });
  } catch {
    return NextResponse.json({ groupLink: "" });
  }
}
