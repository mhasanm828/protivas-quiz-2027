import { NextResponse } from "next/server";
import { registrations, stats } from "../../../lib/db";
import { telegram } from "../../../lib/telegram";

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const regNumber = String(body.regNumber || "").trim();
  const name = String(body.name || "").trim();
  const fatherName = String(body.fatherName || "").trim();
  const mobile = String(body.mobile || "").replace(/[\s-]/g, "");
  const college = String(body.college || "Government Brojomohun College, Barishal").trim();
  const department = String(body.department || "").trim();
  const year = String(body.year || "").trim();
  const session = String(body.session || "").trim();
  const verified = Boolean(body.verified);

  if (!/^\d{11}$/.test(regNumber)) return NextResponse.json({ error: "Please enter a valid 11-digit registration number." }, { status: 400 });
  if (!name || !department || !session) return NextResponse.json({ error: "Please fill in all fields." }, { status: 400 });
  if (!/^01[3-9]\d{8}$/.test(mobile)) return NextResponse.json({ error: "Please enter a valid 11-digit mobile number." }, { status: 400 });
  if (!["2nd Year", "3rd Year", "4th Year"].includes(year)) return NextResponse.json({ error: "Registration is only for 2nd, 3rd and 4th year students." }, { status: 400 });

  const col = await registrations();
  if (!col) return NextResponse.json({ error: "Online registration is not active yet. Please send your information using the WhatsApp button." }, { status: 503 });

  const existing = await col.findOne({ $or: [{ regNumber }, { mobile }] });
  if (existing) {
    return NextResponse.json({
      error: existing.regNumber === regNumber
        ? `This registration number is already registered. Serial: ${existing.serial}`
        : `This mobile number is already registered. Serial: ${existing.serial}`,
    }, { status: 409 });
  }

  const serial = (await col.countDocuments()) + 1;
  await col.insertOne({
    serial, regNumber, name, fatherName, mobile, college, department, year, session,
    verified, status: "pending", createdAt: new Date(),
  });
  const total = await col.countDocuments();
  const approved = await col.countDocuments({ status: "approved" });
  const pending = await col.countDocuments({ status: "pending" });
  const statCol = await stats();
  const st = statCol ? await statCol.findOne({ _id: "main" }) : null;
  await telegram(`🎓 New Quiz Registration\nSerial: ${serial}\nName: ${name}\nDepartment: ${department}\nYear: ${year} (${session})\nVerified: ${verified ? "Yes" : "Manual"}\nStatus: Pending approval\n\n📊 Total: ${total} | Approved: ${approved} | Pending: ${pending}\n👀 Visitors: ${st?.visits || 0} | Verify attempts: ${st?.verifyAttempts || 0}`);
  return NextResponse.json({ ok: true, serial });
}
