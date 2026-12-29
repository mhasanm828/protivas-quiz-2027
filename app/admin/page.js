import { registrations } from "../../lib/db";
export const dynamic = "force-dynamic";

export default async function Admin({ searchParams }) {
  if (!process.env.ADMIN_PASSWORD || searchParams?.key !== process.env.ADMIN_PASSWORD) {
    return <main className="wrap"><section className="card"><h2>Admin</h2><p>Enter with the correct key: /admin?key=...</p></section></main>;
  }
  const col = await registrations();
  const rows = col ? await col.find({}).sort({ serial: 1 }).toArray() : [];
  return (
    <main className="wrap">
      <section className="card">
        <h2>Registrations ({rows.length})</h2>
        {!col && <p>MONGODB_URI is not set, so the list is empty.</p>}
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead><tr><th>Serial</th><th>Name</th><th>Mobile</th><th>College</th><th>Department</th><th>Year</th><th>Session</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={String(r._id)}><td>{r.serial}</td><td>{r.name}</td><td>{r.mobile}</td><td>{r.college}</td><td>{r.department}</td><td>{r.year}</td><td>{r.session}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
