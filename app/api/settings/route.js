import { NextResponse } from "next/server";
import { stats } from "../../../lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const sc = await stats();
    const sd = sc ? await sc.findOne({ _id: "main" }) : null;
    return NextResponse.json({ visitors: sd?.visits || 0 });
  } catch {
    return NextResponse.json({ visitors: 0 });
  }
}
