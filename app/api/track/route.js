import { NextResponse } from "next/server";
import { bump } from "../../../lib/db";
export async function POST() {
  await bump("visits");
  return NextResponse.json({ ok: true });
}
