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
  const [statusFilter, setStatusFilter] = useState("all");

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
    if (!s) return rows;
    return rows.filter((r) => JSON.stringify(r).toLowerCase().includes(s));
  }, [rows, q]);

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
      body: JSON.stringify({ groupLink, groupMessage, teamCode }),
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
    if (r.verified && okSession && okCollege) return ["Eligible", "ok"];
    if (!okSession) return ["Wrong session", "err"];
    if (!r.verified) return ["Manual — check", "err"];
    return ["Check college", "err"];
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
      <nav className="admin-nav">
        <span className="admin-brand">🎓 Quiz 2027 Admin</span>
        <a href="#overview">Overview</a>
        <a href="#registrations">Registrations</a>
        <a href="#team">Team</a>
        <a href="#group">Group Message</a>
        <a href="#departments">Departments</a>
        <a href="/" target="_blank" rel="noreferrer">View Site ↗</a>
        <a href="/team" target="_blank" rel="noreferrer">Team View ↗</a>
      </nav>

      <section className="stats" id="overview">
        <div className="prize"><span>Total</span><b>{rows.length}</b><span>registrations</span></div>
        <div className="prize"><span>3rd Year</span><b>{third}</b><span>students</span></div>
        <div className="prize"><span>4th Year</span><b>{fourth}</b><span>students</span></div>
        <div className="prize"><span>Verified</span><b>{verified}</b><span>by reg. number</span></div>
      </section>
      {siteStats && (
        <section className="stats">
          <div className="card stat"><span>Total Visitors</span><b>{siteStats.visits}</b><small>Today: {siteStats.todayVisits}</small></div>
          <div className="card stat"><span>Number Verify Attempts</span><b>{siteStats.verifyAttempts}</b><small>Today: {siteStats.todayVerify}</small></div>
          <div className="card stat"><span>Verified Successfully</span><b>{siteStats.verifySuccess}</b></div>
          <div className="card stat"><span>Conversion</span><b>{siteStats.visits ? Math.round((rows.length / siteStats.visits) * 100) : 0}%</b><small>Visitors → Registered</small></div>
        </section>
      )}

      <section className="card">
        <h2 id="departments">Department-wise Statistics</h2>
        {deptStats.length === 0 && <p>No registrations yet.</p>}
        {deptStats.map(([dept, count]) => (
          <div className="dept-row" key={dept}>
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
        <h2 id="registrations">Registrations ({filtered.length})</h2>
        <div className="admin-tools">
          {["all", "pending", "approved", "rejected"].map((f) => (
            <button key={f} type="button" className={statusFilter === f ? "" : "ghost"} onClick={() => setStatusFilter(f)}>
              {f[0].toUpperCase() + f.slice(1)} ({f === "all" ? rows.length : rows.filter((r) => (r.status || "pending") === f).length})
            </button>
          ))}
        </div>
        <div className="admin-tools">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, registration, mobile, department..." />
          <button type="button" onClick={downloadCsv}>Download CSV</button>
          <button type="button" onClick={() => load(key)}>Refresh</button>
        </div>
        {error && <div className="msg err">{error}</div>}
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead><tr><th>#</th><th>Student</th><th>Contact &amp; Department</th><th>Eligibility</th><th>Action</th></tr></thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.serial}>
                  <td><b>{r.serial}</b></td>
                  <td><b>{r.regNumber}</b><div className="sub">{r.session} | {r.year}</div><div><b>{r.name}</b></div><div className="sub">Father: {r.fatherName || "—"}</div></td>
                  <td><a href={`tel:+88${r.mobile}`}>{r.mobile}</a><div className="sub">{r.department}</div></td>
                  <td><span className={`badge ${eligibility(r)[1]}`}>{eligibility(r)[0]}</span></td>
                  <td>
                    <span className={`badge ${(r.status || "pending") === "approved" ? "ok" : (r.status || "pending") === "rejected" ? "err" : ""}`}>{r.status || "pending"}</span>
                    <div className="row-actions">
                      {(r.status || "pending") !== "approved" && <button type="button" className="approve" title="Approve" onClick={() => setStatus(r.serial, "approved")}>✓ Approve</button>}
                      {(r.status || "pending") !== "rejected" && <button type="button" className="del" title="Reject" onClick={() => setStatus(r.serial, "rejected")}>✕</button>}
                      <button type="button" className="ghost icon-btn" title="Delete" onClick={() => remove(r.serial)}>🗑</button>
                    </div>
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
    </main>
  );
}
