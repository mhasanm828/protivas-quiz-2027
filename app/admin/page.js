"use client";
import { useEffect, useMemo, useState } from "react";

export default function Admin() {
  const [key, setKey] = useState("");
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [groupLink, setGroupLink] = useState("");
  const [groupMessage, setGroupMessage] = useState("");
  const [saved, setSaved] = useState("");
  const [siteStats, setSiteStats] = useState(null);
  const [teamCode, setTeamCode] = useState("");
  const [statusFilter, setStatusFilter] = useState("pending");
  const [deptFilter, setDeptFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState("all");
  const [editing, setEditing] = useState(null);
  const [editMsg, setEditMsg] = useState("");
  const [regLimit, setRegLimit] = useState(0);
  const [verifiedHistory, setVerifiedHistory] = useState([]);
  const [vhDept, setVhDept] = useState("all");
  const [vhSession, setVhSession] = useState("all");

  async function load(k) {
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/admin", { headers: { "x-admin-key": k } });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Login failed."); setRows(null); }
      else {
        setRows(data.rows || []);
        setGroupLink(data.groupLink || "");
        setGroupMessage(data.groupMessage || "Assalamu Alaikum {name}, your Quiz Competition 2027 registration is confirmed. Serial: {serial}. Please join the participant group: {groupLink} — Daily BMC, sponsored by Protivas BCS Coaching Centre, Barishal.");
        setSiteStats(data.stats || null);
        setTeamCode(data.teamCode || "");
        setRegLimit(data.regLimit || 0);
        setVerifiedHistory(data.verifiedHistory || []);
        sessionStorage.setItem("protivas-admin-key", k);
        if (data.error) setError(data.error);
      }
    } catch { setError("Connection problem."); }
    setBusy(false);
  }

  useEffect(() => {
    const saved = sessionStorage.getItem("protivas-admin-key");
    if (saved) { setKey(saved); load(saved); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    if (!rows) return [];
    const s = q.trim().toLowerCase();
    return rows.filter((r) => {
      const st = r.status || "pending";
      if (statusFilter === "verified-pending" && !(r.verified && st === "pending")) return false;
      if (["approved", "pending", "rejected"].includes(statusFilter) && st !== statusFilter) return false;
      if (statusFilter === "manual" && r.verified) return false;
      if (deptFilter !== "all" && r.department !== deptFilter) return false;
      if (yearFilter !== "all" && r.year !== yearFilter) return false;
      return !s || JSON.stringify(r).toLowerCase().includes(s);
    });
  }, [rows, q, statusFilter, deptFilter, yearFilter]);

  function downloadCsv() {
    const head = ["Serial", "Registration", "Name", "Father", "Mobile", "College", "Department", "Year", "Session", "Verified"];
    const lines = [head.join(",")].concat(filtered.map((r) =>
      [r.serial, r.regNumber, r.name, r.fatherName, r.mobile, r.college, r.department, r.year, r.session, r.verified ? "Yes" : "No"]
        .map((v) => `"${String(v ?? "").replaceAll('"', '""')}"`).join(",")));
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url; a.download = "protivas-quiz-registrations.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  async function saveGroup() {
    setSaved("");
    const res = await fetch("/api/admin", {
      method: "POST", headers: { "Content-Type": "application/json", "x-admin-key": key },
      body: JSON.stringify({ groupLink, groupMessage, teamCode, regLimit: Number(regLimit) || 0 }),
    });
    const data = await res.json();
    setSaved(res.ok ? "Saved. Students will now see the group button after registration." : (data.error || "Save failed."));
  }

  function messageFor(r) {
    const template = groupMessage || "Assalamu Alaikum {name}, your Quiz Competition 2027 registration is confirmed. Serial: {serial}. Please join the participant group: {groupLink}";
    return template.replaceAll("{name}", r.name).replaceAll("{serial}", String(r.serial)).replaceAll("{groupLink}", groupLink);
  }

  async function setStatus(serial, status) {
    await fetch("/api/admin", {
      method: "PATCH", headers: { "Content-Type": "application/json", "x-admin-key": key },
      body: JSON.stringify({ serial, status }),
    });
    setRows((rs) => rs.map((r) => (r.serial === serial ? { ...r, status } : r)));
  }

  async function markSent(serial) {
    setRows((rs) => rs.map((r) => (r.serial === serial ? { ...r, invitationSent: true } : r)));
    await fetch("/api/admin", {
      method: "PATCH", headers: { "Content-Type": "application/json", "x-admin-key": key },
      body: JSON.stringify({ serial, invitationSent: true }),
    });
  }

  function eligibility(r) {
    const okSession = ["2021-22", "2022-23", "2023-24", "21-22", "22-23", "23-24"].includes(r.session);
    const okCollege = /B\.? ?M\.? COLLEGE|BROJOMOHUN/i.test(r.college || "");
    if (!okSession) return ["Wrong session", "err"];
    if (okCollege) return [r.verified ? "✅ Eligible (Verified)" : "✅ Eligible", "ok"];
    if (!r.verified) return ["📝 Manual — check", "err"];
    return ["Check college", "err"];
  }

  async function saveEdit(e) {
    e.preventDefault(); setEditMsg("");
    const res = await fetch("/api/admin", {
      method: "PATCH", headers: { "Content-Type": "application/json", "x-admin-key": key },
      body: JSON.stringify({ serial: editing.serial, edit: editing }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setEditMsg(data.error || "Edit failed."); return; }
    setRows((rs) => rs.map((r) => (r.serial === editing.serial ? { ...r, ...editing } : r)));
    setEditing(null);
  }

  const [rechecking, setRechecking] = useState(false);
  async function recheckAll() {
    setRechecking(true);
    const res = await fetch("/api/admin", {
      method: "PATCH", headers: { "Content-Type": "application/json", "x-admin-key": key },
      body: JSON.stringify({ recheck: true }),
    });
    const data = await res.json().catch(() => ({}));
    setRechecking(false);
    alert(data.message || data.error || "Done");
    load(key);
  }

  async function remove(serial) {
    if (!confirm(`Delete registration serial ${serial}?`)) return;
    await fetch("/api/admin", {
      method: "DELETE", headers: { "Content-Type": "application/json", "x-admin-key": key },
      body: JSON.stringify({ serial }),
    });
    load(key);
  }

  if (!rows) {
    return (
      <main className="wrap">
        <section className="card admin-login">
          <h2>Admin Login</h2>
          <p>Protivas Quiz Competition 2027 — registration panel</p>
          <form onSubmit={(e) => { e.preventDefault(); load(key); }}>
            <label>Admin password
              <input type="password" required value={key} onChange={(e) => setKey(e.target.value)} placeholder="Admin password" />
            </label>
            <button disabled={busy}>{busy ? "Checking..." : "Login"}</button>
            {error && <div className="msg err">{error}</div>}
          </form>
        </section>
      </main>
    );
  }

  const second = rows.filter((r) => r.session === "2023-24" || r.session === "23-24").length;
  const third = rows.filter((r) => r.year === "3rd Year").length;
  const fourth = rows.filter((r) => r.year === "4th Year").length;
  const verified = rows.filter((r) => r.verified).length;
  const deptStats = Object.entries(rows.reduce((acc, r) => {
    const d = r.department || "Unknown";
    acc[d] = (acc[d] || 0) + 1;
    return acc;
  }, {})).sort((a, b) => b[1] - a[1]);
  const maxDept = deptStats.length ? deptStats[0][1] : 1;

  return (
    <main className="wrap wide">
      <nav className="admin-nav pill-nav">
        <span className="admin-brand">🎓 Quiz 2027 Admin</span>
        <a href="#overview">Overview</a>
        <a href="#registrations">Registrations</a>
        <a href="#verified-history">Verified History</a>
        <a href="#limit">Limit</a>
        <a href="/verify-names">Verify Names</a>
        <a href="#team">Team</a>
        <a href="#group">Group Message</a>
        <a href="#departments">Departments</a>
        <a href="/" target="_blank" rel="noreferrer">View Site ↗</a>
        <a href="/team" target="_blank" rel="noreferrer">Team View ↗</a>
      </nav>

      <section className="stats" id="overview">
        <div className="prize"><span>Total</span><b>{rows.length}</b><span>registrations</span></div>
        <div className="prize"><span>New 3rd (2023-24)</span><b>{second}</b><span>students</span></div>
        <div className="prize"><span>Old 3rd Year</span><b>{third}</b><span>students</span></div>
        <div className="prize"><span>4th Year</span><b>{fourth}</b><span>students</span></div>
        <div className="prize"><span>Verified</span><b>{verified}</b><span>by reg. number</span></div>
      </section>
      {siteStats && (
        <section className="stats">
          <div className="card stat"><span>Total Visitors</span><b>{siteStats.visits}</b><small>Today: {siteStats.todayVisits}</small></div>
          <div className="card stat"><span>Verify চেষ্টা (মোট)</span><b>{siteStats.verifyAttempts}</b><small>Today: {siteStats.todayVerify}</small></div>
          <div className="card stat"><span>Verify সফল (মোট)</span><b>{siteStats.verifySuccess}</b></div>
          <div className="card stat"><span>Conversion</span><b>{siteStats.visits ? Math.round((rows.length / siteStats.visits) * 100) : 0}%</b><small>Visitors → Registered</small></div>
        </section>
      )}

      <section className="card">
        <h2 id="departments">Department-wise Statistics</h2>
        {deptStats.length === 0 && <p>No registrations yet.</p>}
        {deptStats.map(([dept, count]) => (
          <div className="dept-row clickable" key={dept} onClick={() => { setDeptFilter(dept); document.getElementById("registrations")?.scrollIntoView({ behavior: "smooth" }); }} title="Filter by this department">
            <span><b>{dept}</b></span><span>{count} student{count > 1 ? "s" : ""}</span>
            <div className="dept-bar"><i style={{ width: `${Math.round((count / maxDept) * 100)}%` }} /></div>
          </div>
        ))}
      </section>

      <section className="card">
        <h2 id="group">Participant Group Link</h2>
        <form onSubmit={(e) => { e.preventDefault(); saveGroup(); }}>
          <label>Group link (WhatsApp / Facebook)
            <input value={groupLink} onChange={(e) => setGroupLink(e.target.value)} placeholder="https://chat.whatsapp.com/..." />
          </label>
          <label>Message to send students
            <textarea value={groupMessage} onChange={(e) => setGroupMessage(e.target.value)}
              placeholder={"Assalamu Alaikum {name}, your Quiz Competition 2027 registration is confirmed. Serial: {serial}. Please join the participant group: {groupLink}"} />
          </label>
          <p className="hint">Use {"{name}"}, {"{serial}"} and {"{groupLink}"} — they will be replaced automatically for each student. After saving, students see a “Join the Participant Group” button right after registration, and you can send the link to each student on WhatsApp from the table below.</p>
          <button type="submit">Save Group Link &amp; Message</button>
          {saved && <div className="msg ok">{saved}</div>}
        </form>
      </section>

      <section className="card">
        <h2 id="team">Team Section</h2>
        <p className="hint">Team members open <b>/team</b> and enter the team code. They see only statistics and the approved participants list — no mobile numbers, no pending/rejected students.</p>
        <form onSubmit={(e) => { e.preventDefault(); saveGroup(); }}>
          <label>Team Code
            <input value={teamCode} onChange={(e) => setTeamCode(e.target.value)} placeholder="e.g. protivas-team-2027" />
          </label>
          <button type="submit">Save Team Code</button>
          {saved && <div className="msg ok">{saved}</div>}
        </form>
        {siteStats && (
          <div className="stats" style={{ marginTop: 14 }}>
            <div className="card stat"><span>Team Login Attempts</span><b>{siteStats.teamLoginAttempts || 0}</b></div>
            <div className="card stat"><span>Successful Logins</span><b>{siteStats.teamLoginSuccess || 0}</b></div>
            <div className="card stat"><span>Wrong Code Attempts</span><b>{siteStats.teamLoginFail || 0}</b></div>
          </div>
        )}
      </section>

      <section className="card">
        <h2 id="limit">Registration Limit</h2>
        <p className="hint">Set the maximum number of registrations. When the limit is full, registration closes automatically. Set 0 for no limit. Current total: <b>{rows.length}</b></p>
        <form onSubmit={(e) => { e.preventDefault(); saveGroup(); }}>
          <label>Maximum registrations
            <input type="number" min="0" value={regLimit} onChange={(e) => setRegLimit(e.target.value)} placeholder="e.g. 150" />
          </label>
          <button type="submit">Save Limit</button>
          {saved && <div className="msg ok">{saved}</div>}
        </form>
      </section>

      <section className="card">
        <h2 id="verified-history">Verified History ({verifiedHistory.filter((v) => (vhDept === "all" || v.department === vhDept) && (vhSession === "all" || v.session === vhSession)).length})</h2>
        <p className="hint">Students who verified their registration number successfully, sorted by college and department.</p>
        <div className="admin-tools">
          <select value={vhDept} onChange={(e) => setVhDept(e.target.value)}>
            <option value="all">All departments</option>
            {[...new Set(verifiedHistory.map((v) => v.department).filter(Boolean))].sort().map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <select value={vhSession} onChange={(e) => setVhSession(e.target.value)}>
            <option value="all">All sessions</option>
            {[...new Set(verifiedHistory.map((v) => v.session).filter(Boolean))].sort().map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <table><thead><tr><th>Name</th><th>Registration</th><th>College</th><th>Department</th><th>Session</th><th>Times</th></tr></thead>
          <tbody>{verifiedHistory.filter((v) => (vhDept === "all" || v.department === vhDept) && (vhSession === "all" || v.session === vhSession)).map((v) => (
            <tr key={v.regNumber}><td><b>{v.name}</b></td><td>{v.regNumber}</td><td>{v.college}</td><td>{v.department}</td><td>{v.session}</td><td>{v.count}</td></tr>
          ))}</tbody></table>
        {verifiedHistory.length === 0 && <p className="hint">No verified history yet. New verifications will appear here.</p>}
      </section>

      <section className="card">
        <h2 id="registrations">Registrations ({filtered.length})</h2>
        <div className="filter-bar">
          {[
            ["approved", "🟢 Approved", rows.filter((r) => (r.status || "pending") === "approved").length],
            ["pending", "⏳ Pending", rows.filter((r) => (r.status || "pending") === "pending").length],
            ["rejected", "🔴 Rejected", rows.filter((r) => (r.status || "pending") === "rejected").length],
            ["all", "📋 All", rows.length],
          ].map(([f, label, count]) => (
            <button key={f} type="button" className={`filter-btn ${statusFilter === f ? "active" : ""}`} onClick={() => setStatusFilter(f)}>
              {label} <span className="count">{count}</span>
            </button>
          ))}
        </div>
        <div className="admin-tools">
          <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} aria-label="Filter by department">
            <option value="all">🏫 All Departments</option>
            {deptStats.map(([dept, count]) => <option key={dept} value={dept}>{dept} ({count})</option>)}
          </select>
          <select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)} aria-label="Filter by year">
            <option value="all">🎓 All Years</option>
            <option>3rd Year</option><option>4th Year</option>
          </select>
          {(deptFilter !== "all" || yearFilter !== "all") && <button type="button" className="ghost" onClick={() => { setDeptFilter("all"); setYearFilter("all"); }}>Clear filters ✕</button>}
        </div>
        <div className="admin-tools">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, registration, mobile, department..." />
          <button type="button" onClick={downloadCsv}>Download CSV</button>
          <button type="button" onClick={() => load(key)}>Refresh</button>
          <button type="button" onClick={recheckAll}>🔄 Re-check Manual/Pending</button>
        </div>
        {error && <div className="msg err">{error}</div>}
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead><tr><th>#</th><th>Student</th><th>Contact &amp; Department</th><th>Eligibility</th><th>Action</th></tr></thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.serial}>
                  <td><b>{r.serial}</b></td>
                  <td><b>{r.regNumber}</b><div className="sub">{r.session} | {r.session === "2023-24" || r.session === "23-24" ? "New 3rd Year" : r.session === "2022-23" || r.session === "22-23" ? "Old 3rd Year" : "4th Year"}</div><div><b>{r.name}</b></div><div className="sub">Father: {r.fatherName || "—"}</div></td>
                  <td><a href={`tel:+88${r.mobile}`}>{r.mobile}</a><div className="sub">{r.department}</div></td>
                  <td><span className={`badge ${eligibility(r)[1]}`}>{eligibility(r)[0]}</span></td>
                  <td>
                    <span className={`badge ${(r.status || "pending") === "approved" ? "ok" : (r.status || "pending") === "rejected" ? "err" : ""}`}>{r.status || "pending"}</span>
                    <div className="row-actions">
                      {(r.status || "pending") !== "approved" && <button type="button" className="approve" title="Approve" onClick={() => setStatus(r.serial, "approved")}>✓ Approve</button>}
                      {(r.status || "pending") !== "rejected" && <button type="button" className="del" title="Reject" onClick={() => setStatus(r.serial, "rejected")}>✕</button>}
                      <button type="button" className="ghost icon-btn" title="Edit" onClick={() => { setEditing({ ...r }); setEditMsg(""); }}>✏️ Edit</button>
                      <button type="button" className="ghost icon-btn" title="Delete" onClick={() => remove(r.serial)}>🗑</button>
                    </div>
                    {(r.status || "pending") === "rejected" && (
                      <a className="wa-send" target="_blank" rel="noreferrer" href={`https://wa.me/88${r.mobile}?text=${encodeURIComponent(`Assalamu Alaikum ${r.name}, thank you for registering for Quiz Competition 2027. This competition is only for BM College students (New 3rd Year 2023-24, Old 3rd Year 2022-23, 4th Year 2021-22), so your registration (Serial ${r.serial}) could not be approved. If your information was wrong, please reply with your correct NU registration number.`)}`}>💬 Send rejection message</a>
                    )}
                    {(r.status || "pending") === "approved" && (
                      r.invitationSent
                        ? <div className="sent-note">✓ Successfully sent</div>
                        : groupLink
                          ? <a className="wa-send" target="_blank" rel="noreferrer" onClick={() => markSent(r.serial)} href={`https://wa.me/88${r.mobile}?text=${encodeURIComponent(messageFor(r))}`}>💬 Send on WhatsApp</a>
                          : <div className="sub">Set group link first</div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!filtered.length && <p>No registrations found.</p>}
        </div>
      </section>
      {editing && (
        <div className="modal-bg" onClick={() => setEditing(null)}>
          <form className="modal card" onClick={(e) => e.stopPropagation()} onSubmit={saveEdit}>
            <h2>✏️ Edit Serial {editing.serial}</h2>
            {[["regNumber", "Registration Number"], ["name", "Name"], ["fatherName", "Father's Name"], ["mobile", "Mobile (WhatsApp)"], ["department", "Department"], ["session", "Session"], ["college", "College"]].map(([k, label]) => (
              <label key={k}>{label}
                <input value={editing[k] || ""} onChange={(e) => setEditing({ ...editing, [k]: e.target.value })} />
              </label>
            ))}
            <label>Year
              <select value={editing.year} onChange={(e) => setEditing({ ...editing, year: e.target.value })}>
                <option>3rd Year</option><option>4th Year</option>
              </select>
            </label>
            {editMsg && <div className="msg err">{editMsg}</div>}
            <button type="submit">💾 Save Changes</button>
            <button type="button" className="ghost" onClick={() => setEditing(null)}>Cancel</button>
          </form>
        </div>
      )}
    </main>
  );
}
