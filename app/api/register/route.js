import { NextResponse } from "next/server";
import { registrations, settings, stats } from "../../../lib/db";
import { telegram } from "../../../lib/telegram";
import { lookupStudent, isBmCollege } from "../../../lib/nuLookup";

const regHits = new Map();
export async function POST(req) {
  const ip = req.headers.get("x-forwarded-for") || "unknown";
  const now = Date.now();
  const hits = (regHits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  if (hits.length >= 8) return NextResponse.json({ error: "Too many attempts. Please try again after a few minutes." }, { status: 429 });
  hits.push(now); regHits.set(ip, hits);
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

  if (!/^\d{11}$/.test(regNumber)) return NextResponse.json({ error: regNumber?.startsWith("01") ? "This looks like a mobile number. Please enter your NU registration number." : "Please enter a valid 11-digit registration number." }, { status: 400 });
  if (!name || !department || !session) return NextResponse.json({ error: "Please fill in all fields." }, { status: 400 });
  if (/^01[3-9]\d{8}$/.test(regNumber)) return NextResponse.json({ error: "This looks like a mobile number. Please enter your NU registration number." }, { status: 400 });
  if (!/^2[123]\d{9}$/.test(regNumber)) return NextResponse.json({ error: "Please enter your correct NU registration number. It must start with your session year (21, 22 or 23)." }, { status: 400 });
  if (!/^01[3-9]\d{8}$/.test(mobile)) return NextResponse.json({ error: "Please enter a valid 11-digit mobile number." }, { status: 400 });
  if (!["2nd Year", "3rd Year", "4th Year"].includes(year)) return NextResponse.json({ error: "Registration is only for 2nd, 3rd and 4th year students." }, { status: 400 });

  const col = await registrations();
  if (!col) return NextResponse.json({ error: "Online registration is not active yet. Please send your information using the WhatsApp button." }, { status: 503 });

  try {
    const sc = await settings(); const doc = sc ? await sc.findOne({ _id: "main" }) : null;
    const limit = Number(doc?.regLimit || 0);
    if (limit > 0 && (await col.countDocuments({ status: { $ne: "rejected" } })) >= limit) {
      return NextResponse.json({ error: "Registration is closed. All seats are full." }, { status: 403 });
    }
  } catch {}
  const existing = await col.findOne({ $or: [{ regNumber }, { mobile }] });
  if (existing) {
    return NextResponse.json({
      error: existing.regNumber === regNumber
        ? `This registration number is already registered. Serial: ${existing.serial}`
        : `This mobile number is already registered. Serial: ${existing.serial}`,
    }, { status: 409 });
  }

  // Never trust client-sent verified/fields: re-check the registration number
  // on the server. Only a verified BM College student is auto-approved, and
  // the stored name/session/department come from the server record.
  let final = { name, fatherName, college, department, year, session };
  let isVerified = false;
  let status = "pending";
  let found = null;
  try {
    const s = await lookupStudent(regNumber);
    found = s;
    if (s && s.year && isBmCollege(s.college)) {
      final = { name: s.name, fatherName: s.fatherName, college: s.college, department: s.department, year: s.year, session: s.session };
      isVerified = true;
      status = "approved";
    }
  } catch {}
  // Manual form stays for irregular BM students, but a registration number
  // that NU shows as another college / wrong session cannot apply at all.
  if (!isVerified && found && (!isBmCollege(found.college) || !found.year)) {
    return NextResponse.json({ error: "This competition is only for eligible BM College students (New 3rd Year 2023-24, Old 3rd Year 2022-23, 4th Year 2021-22). This registration number is not eligible." }, { status: 400 });
  }
  const last = await col.find().sort({ serial: -1 }).limit(1).toArray();
  const serial = (last[0]?.serial || 0) + 1;
  await col.insertOne({
    serial, regNumber, ...final, mobile,
    verified: isVerified, status, createdAt: new Date(),
  });
  const total = await col.countDocuments();
  const approved = await col.countDocuments({ status: "approved" });
  const pending = await col.countDocuments({ status: "pending" });
  const statCol = await stats();
  const st = statCol ? await statCol.findOne({ _id: "main" }) : null;
  await telegram(`🎓 New Quiz Registration\nSerial: ${serial}\nName: ${final.name}\nDepartment: ${final.department}\nYear: ${final.year} (${final.session})\nVerified: ${isVerified ? "Yes" : "Manual"}\nStatus: ${status === "approved" ? "Auto-approved" : "Pending approval"}\n\n📊 Total: ${total} | Approved: ${approved} | Pending: ${pending}\n👀 Visitors: ${st?.visits || 0} | Verify attempts: ${st?.verifyAttempts || 0}`);
  let groupLink = "";
  if (isVerified) {
    try { const sc2 = await settings(); const doc = sc2 && await sc2.findOne({ _id: "main" }); groupLink = doc?.groupLink || ""; } catch {}
  }
  return NextResponse.json({ ok: true, serial, status, verified: isVerified, groupLink, student: isVerified ? { name: final.name, department: final.department, year: final.year, session: final.session } : null });
}
