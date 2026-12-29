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

  if (!name || !college || !department) return NextResponse.json({ error: "সব তথ্য দিন।" }, { status: 400 });
  if (!/^01[3-9]\d{8}$/.test(mobile)) return NextResponse.json({ error: "সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন।" }, { status: 400 });
  if (!["৩য় বর্ষ", "৪র্থ বর্ষ"].includes(year)) return NextResponse.json({ error: "রেজিস্ট্রেশন শুধু ৩য় ও ৪র্থ বর্ষের জন্য।" }, { status: 400 });

  const col = await registrations();
  if (!col) return NextResponse.json({ error: "অনলাইন রেজিস্ট্রেশন এখনো চালু হয়নি। WhatsApp বাটনে তথ্য পাঠিয়ে দিন।" }, { status: 503 });

  const existing = await col.findOne({ mobile });
  if (existing) return NextResponse.json({ error: `এই মোবাইল নম্বরে আগেই রেজিস্ট্রেশন হয়েছে। সিরিয়াল: ${existing.serial}` }, { status: 409 });

  const serial = (await col.countDocuments()) + 1;
  await col.insertOne({ serial, name, mobile, college, department, year, session, createdAt: new Date() });
  return NextResponse.json({ ok: true, serial });
}
