"use client";
import { useEffect, useState } from "react";

export default function Team() {
  const [code, setCode] = useState("");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load(c) {
    setBusy(true); setError("");
    const res = await fetch("/api/team", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: c }),
    });
    const d = await res.json();
    setBusy(false);
    if (!res.ok) { setError(d.error || "Could not load."); return; }
    sessionStorage.setItem("protivas-team-code", c);
    setData(d);
  }

  useEffect(() => {
    const saved = sessionStorage.getItem("protivas-team-code");
    if (saved) { setCode(saved); load(saved); }
  }, []);

  if (!data) return (
    <main><div className="wrap">
      <section className="card admin-login">
        <h2>Team View</h2>
        <p className="hint">Statistics and approved participants only. Enter the team code from the admin.</p>
        <form onSubmit={(e) => { e.preventDefault(); load(code); }}>
          <label>Team Code<input required type="password" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Team code" /></label>
          <button disabled={busy}>{busy ? "Loading..." : "View"}</button>
          {error && <div className="msg err">{error}</div>}
        </form>
      </section>
    </div></main>
  );

  const st = data.stats;
  const maxDept = data.deptStats.length ? data.deptStats[0][1] : 1;
  return (
    <main><div className="wrap wide">
      <section className="card"><h2>Quiz Competition 2027 — Team Statistics</h2>
        <div className="admin-tools"><button type="button" className="ghost" onClick={() => load(code)}>Refresh</button></div>
      </section>
      <section className="stats">
        <div className="card stat"><span>Visitors</span><b>{st.visits}</b></div>
        <div className="card stat"><span>Verify Attempts</span><b>{st.verifyAttempts}</b></div>
        <div className="card stat"><span>Total Registrations</span><b>{st.totalRegistrations}</b></div>
        <div className="card stat"><span>Approved</span><b>{st.approved}</b><small>3rd Year: {st.thirdYear} • 4th Year: {st.fourthYear}</small></div>
      </section>
      <section className="card"><h2>Department-wise (Approved)</h2>
        {data.deptStats.length === 0 && <p>No approved participants yet.</p>}
        {data.deptStats.map(([dept, count]) => (
          <div className="dept-row" key={dept}><span><b>{dept}</b></span><span>{count}</span>
            <div className="dept-bar"><i style={{ width: `${Math.round((count / maxDept) * 100)}%` }} /></div></div>
        ))}
      </section>
      <section className="card"><h2>Approved Participants ({data.rows.length})</h2>
        <div className="table-wrap"><table>
          <thead><tr><th>Serial</th><th>Name</th><th>Department</th><th>Year</th><th>Session</th></tr></thead>
          <tbody>{data.rows.map((r) => (
            <tr key={r.serial}><td>{r.serial}</td><td>{r.name}</td><td>{r.department}</td><td>{r.year}</td><td>{r.session}</td></tr>
          ))}</tbody>
        </table></div>
      </section>
    </div></main>
  );
}
