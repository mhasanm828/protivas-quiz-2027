import { NextResponse } from "next/server";
import { registrations, settings, stats, verifyHistory } from "../../../lib/db";
import { lookupStudent, isBmCollege } from "../../../lib/nuLookup";
import { telegram } from "../../../lib/telegram";

export const dynamic = "force-dynamic";

const failHits = new Map();
function authorised(req) {
  const ip = req.headers.get("x-forwarded-for") || "unknown";
  const now = Date.now();
  const fails = (failHits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  if (fails.length >= 10) return false;
  const key = req.headers.get("x-admin-key") || "";
  const expected = process.env.ADMIN_PASSWORD || "";
  let ok = Boolean(expected) && key.length === expected.length;
  if (ok) { let diff = 0; for (let i = 0; i < key.length; i++) diff |= key.charCodeAt(i) ^ expected.charCodeAt(i); ok = diff === 0; }
  if (!ok) { fails.push(now); failHits.set(ip, fails); }
  return ok;
}

export async function GET(req) {
  if (!authorised(req)) return NextResponse.json({ error: "Wrong admin password." }, { status: 401 });
  const col = await registrations();
  if (!col) return NextResponse.json({ rows: [], error: "MONGODB_URI is not set." });
  const rows = await col.find({}).sort({ serial: 1 }).toArray();
  const setCol = await settings();
  const doc = setCol ? await setCol.findOne({ _id: "main" }) : null;
  const statCol = await stats();
  const st = statCol ? await statCol.findOne({ _id: "main" }) : null;
  const today = new Date().toISOString().slice(0, 10);
  return NextResponse.json({
    stats: {
      visits: st?.visits || 0,
      verifyAttempts: st?.verifyAttempts || 0,
      verifySuccess: st?.verifySuccess || 0,
      todayVisits: st?.daily?.[today]?.visits || 0,
      todayVerify: st?.daily?.[today]?.verifyAttempts || 0,
      teamLoginAttempts: st?.teamLoginAttempts || 0,
      teamLoginSuccess: st?.teamLoginSuccess || 0,
      teamLoginFail: st?.teamLoginFail || 0,
    },
    groupLink: doc?.groupLink || "",
    groupMessage: doc?.groupMessage || "",
    teamCode: doc?.teamCode || "",
    regLimit: Number(doc?.regLimit || 0),
    verifiedHistory: await (async () => { try { const vh = await verifyHistory(); if (!vh) return []; const list = await vh.find({}).toArray(); return list.map((v) => ({ regNumber: v.regNumber, name: v.name, college: v.college || "", department: v.department || "", session: v.session || "", year: v.year || "", count: v.count || 1, lastAt: v.lastAt ? new Date(v.lastAt).toISOString() : "" })).sort((a, b) => (a.college + a.department + a.name).localeCompare(b.college + b.department + b.name)); } catch { return []; } })(),
    rows: rows.map((r) => ({
      serial: r.serial, regNumber: r.regNumber || "", name: r.name, fatherName: r.fatherName || "",
      mobile: r.mobile, college: r.college, department: r.department, year: r.year,
      session: r.session, verified: Boolean(r.verified), status: r.status || "pending", invitationSent: Boolean(r.invitationSent),
      createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : "",
    })),
  });
}

export async function DELETE(req) {
  if (!authorised(req)) return NextResponse.json({ error: "Wrong admin password." }, { status: 401 });
  const { serial } = await req.json().catch(() => ({}));
  const col = await registrations();
  if (!col) return NextResponse.json({ error: "MONGODB_URI is not set." }, { status: 503 });
  await col.deleteOne({ serial: Number(serial) });
  return NextResponse.json({ ok: true });
}

export async function POST(req) {
  if (!authorised(req)) return NextResponse.json({ error: "Wrong admin password." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const groupLink = String(body.groupLink || "").trim();
  const groupMessage = String(body.groupMessage || "").trim();
  const teamCode = String(body.teamCode || "").trim();
  const regLimit = Math.max(0, Math.min(100000, Number(body.regLimit || 0) || 0));
  if (groupLink && !/^https:\/\//.test(groupLink)) {
    return NextResponse.json({ error: "Group link must start with https://" }, { status: 400 });
  }
  const col = await settings();
  if (!col) return NextResponse.json({ error: "MONGODB_URI is not set." }, { status: 503 });
  await col.updateOne(
    { _id: "main" },
    { $set: { groupLink, groupMessage, teamCode, regLimit, updatedAt: new Date() } },
    { upsert: true },
  );
  return NextResponse.json({ ok: true, groupLink, groupMessage });
}

export async function PATCH(req) {
  if (!authorised(req)) return NextResponse.json({ error: "Wrong admin password." }, { status: 401 });
  const { serial, status, invitationSent, edit, recheck } = await req.json().catch(() => ({}));
  if (invitationSent) {
    const c = await registrations();
    if (!c) return NextResponse.json({ error: "MONGODB_URI is not set." }, { status: 503 });
    await c.updateOne({ serial: Number(serial) }, { $set: { invitationSent: true, invitationSentAt: new Date() } });
    return NextResponse.json({ ok: true, serial: Number(serial), invitationSent: true });
  }
  if (recheck) {
    const c = await registrations();
    if (!c) return NextResponse.json({ error: "MONGODB_URI is not set." }, { status: 503 });
    // fix duplicate serials first: later duplicates get new serial at end
    const all = await c.find().sort({ createdAt: 1 }).toArray();
    let maxSerial = Math.max(0, ...all.map((r) => r.serial || 0));
    const present = new Set(all.map((r) => r.serial));
    const missing = [];
    for (let i = 1; i <= maxSerial; i++) if (!present.has(i)) missing.push(i);
    const seenSerial = new Set(); let renumbered = 0;
    for (const r of all) {
      if (seenSerial.has(r.serial)) {
        const next = missing.length ? missing.shift() : ++maxSerial;
        await c.updateOne({ _id: r._id }, { $set: { serial: next } }); renumbered++;
      } else seenSerial.add(r.serial);
    }
    const rows = await c.find({ status: "pending" }).limit(30).toArray();
    let approved = 0, checked = 0;
    for (const r of rows) {
      if (!/^\d{11}$/.test(r.regNumber || "")) continue;
      checked++;
      try {
        const found = await lookupStudent(r.regNumber);
        if (found && isBmCollege(found.college) && ["2021-22", "2022-23", "2023-24"].includes(found.session)) {
          await c.updateOne({ serial: r.serial }, { $set: { name: found.name, fatherName: found.fatherName, college: found.college, department: found.department, session: found.session, year: found.year, verified: true, status: "approved", statusAt: new Date() } });
          approved++;
        }
      } catch {}
    }
    return NextResponse.json({ ok: true, message: `Checked ${checked}, auto-approved ${approved}, duplicate serial fixed ${renumbered}.` });
  }
  if (edit && typeof edit === "object") {
    const c = await registrations();
    if (!c) return NextResponse.json({ error: "MONGODB_URI is not set." }, { status: 503 });
    const allowed = ["name", "fatherName", "mobile", "department", "year", "session", "college", "regNumber"];
    const set = {};
    for (const k of allowed) if (edit[k] !== undefined) set[k] = String(edit[k]).trim();
    if (set.mobile && !/^01[3-9]\d{8}$/.test(set.mobile)) return NextResponse.json({ error: "Invalid mobile number." }, { status: 400 });
    if (set.regNumber && !/^\d{11}$/.test(set.regNumber)) return NextResponse.json({ error: "Invalid registration number." }, { status: 400 });
    if (set.regNumber || set.mobile) {
      const dup = await c.findOne({ serial: { $ne: Number(serial) }, $or: [
        ...(set.regNumber ? [{ regNumber: set.regNumber }] : []),
        ...(set.mobile ? [{ mobile: set.mobile }] : []),
      ]});
      if (dup) return NextResponse.json({ error: `Already used by serial ${dup.serial}.` }, { status: 409 });
    }
    set.editedAt = new Date();
    await c.updateOne({ serial: Number(serial) }, { $set: set });
    return NextResponse.json({ ok: true, serial: Number(serial), edited: true });
  }
  if (!["pending", "approved", "rejected"].includes(status)) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }
  const col = await registrations();
  if (!col) return NextResponse.json({ error: "MONGODB_URI is not set." }, { status: 503 });
  await col.updateOne({ serial: Number(serial) }, { $set: { status, statusAt: new Date() } });
  const row = await col.findOne({ serial: Number(serial) });
  const total = await col.countDocuments();
  const approved = await col.countDocuments({ status: "approved" });
  const pending = await col.countDocuments({ status: "pending" });
  await telegram(`${status === "approved" ? "✅ Approved" : status === "rejected" ? "❌ Rejected" : "⏳ Pending"}: Serial ${serial} — ${row?.name || ""} (${row?.department || ""}, ${row?.year || ""})\n📊 Total: ${total} | Approved: ${approved} | Pending: ${pending}`);
  return NextResponse.json({ ok: true, serial: Number(serial), status });
}
