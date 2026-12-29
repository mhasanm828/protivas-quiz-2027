import { NextResponse } from "next/server";
import { settings, stats } from "../../../lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const col = await settings();
    if (!col) return NextResponse.json({ groupLink: "" });
    const doc = await col.findOne({ _id: "main" });
    let visitors = 0;
    try { const sc = await stats(); const sd = sc && await sc.findOne({ _id: "main" }); visitors = sd?.visitors || 0; } catch {}
    return NextResponse.json({ groupLink: doc?.groupLink || "", visitors });
  } catch {
    return NextResponse.json({ groupLink: "" });
  }
}
