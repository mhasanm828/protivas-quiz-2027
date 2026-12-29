import { NextResponse } from "next/server";
import { registrations } from "../../../lib/db";

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const name = String(body.name || "").trim();
  const mobile = String(body.mobile || "").replace(/[\s-]/g, "");
  const college = String(body.college || "").trim();
  const department = String(body.department || "").trim();
  const year = String(body.year || "").trim();
  const session = String(body.session || "").trim();

  if (!name || !college || !department) return NextResponse.json({ error: "Please fill in all fields." }, { status: 400 });
  if (!/^01[3-9]\d{8}$/.test(mobile)) return NextResponse.json({ error: "Please enter a valid 11-digit mobile number." }, { status: 400 });
  if (!["3rd Year", "4th Year"].includes(year)) return NextResponse.json({ error: "Registration is only for 3rd and 4th year students." }, { status: 400 });

  const col = await registrations();
  if (!col) return NextResponse.json({ error: "Online registration is not active yet. Please send your information using the WhatsApp button." }, { status: 503 });

  const existing = await col.findOne({ mobile });
  if (existing) return NextResponse.json({ error: `This mobile number is already registered. Serial: ${existing.serial}` }, { status: 409 });

  const serial = (await col.countDocuments()) + 1;
  await col.insertOne({ serial, name, mobile, college, department, year, session, createdAt: new Date() });
  return NextResponse.json({ ok: true, serial });
}
