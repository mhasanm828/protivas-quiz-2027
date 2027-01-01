import { NextResponse } from "next/server";
import { registrations } from "../../../lib/db";
import { lookupStudent } from "../../../lib/nuLookup";
export const dynamic = "force-dynamic";
function authorised(req) {
  const key = req.headers.get("x-admin-key") || "";
  const expected = process.env.ADMIN_PASSWORD || "";
  if (!expected || key.length !== expected.length) return false;
  let diff = 0; for (let i = 0; i < key.length; i++) diff |= key.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}
export async function POST(req) {
  if (!authorised(req)) return NextResponse.json({ error: "Wrong admin password." }, { status: 401 });
  const { regs } = await req.json().catch(() => ({}));
  const list = [...new Set((Array.isArray(regs) ? regs : []).map((r) => String(r).replace(/\D/g, "")).filter((r) => r.length === 11))].slice(0, 500);
  const col = await registrations();
  const rows = col ? await col.find({ regNumber: { $in: list } }).toArray() : [];
  const byReg = new Map(rows.map((r) => [r.regNumber, r]));
  const results = [];
  for (const reg of list) {
    const row = byReg.get(reg);
    if (row) {
      let fatherName = row.fatherName || "", college = row.college || "", department = row.department || "", session = row.session || "", roll = "";
      if (!fatherName) { try { const s = await lookupStudent(reg); if (s) { fatherName = s.fatherName || ""; college = college || s.college || ""; department = department || s.department || ""; session = session || s.session || ""; roll = s.roll || ""; } } catch {} }
      results.push({ reg, name: row.name, fatherName, college, department, session, mobile: row.mobile || "", roll, serial: row.serial, status: row.status, source: "registration" }); continue;
    }
    try {
      const s = await lookupStudent(reg);
      results.push(s ? { reg, name: s.name, fatherName: s.fatherName || "", college: s.college || "", department: s.department || "", session: s.session || "", roll: s.roll || "", source: "NU" } : { reg, name: "", source: "not found" });
    } catch { results.push({ reg, name: "", source: "NU error" }); }
  }
  return NextResponse.json({ results });
}
