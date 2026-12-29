import { registrations } from "../../lib/db";
export const dynamic = "force-dynamic";

export default async function Admin({ searchParams }) {
  if (!process.env.ADMIN_PASSWORD || searchParams?.key !== process.env.ADMIN_PASSWORD) {
    return <main className="wrap"><section className="card"><h2>Admin</h2><p>সঠিক key দিয়ে ঢুকুন: /admin?key=...</p></section></main>;
  }
  const col = await registrations();
  const rows = col ? await col.find({}).sort({ serial: 1 }).toArray() : [];
  return (
    <main className="wrap">
      <section className="card">
        <h2>রেজিস্ট্রেশন তালিকা ({rows.length})</h2>
        {!col && <p>MONGODB_URI সেট করা নেই, তাই তালিকা খালি।</p>}
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead><tr><th>সিরিয়াল</th><th>নাম</th><th>মোবাইল</th><th>কলেজ</th><th>বিভাগ</th><th>বর্ষ</th><th>সেশন</th></tr></thead>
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
