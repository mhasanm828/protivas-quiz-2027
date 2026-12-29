"use client";
import { useState } from "react";
import { LOGO } from "../lib/logo";

const PHONES = ["01738417617", "01675991239", "01303612402"];

export default function Home() {
  const [form, setForm] = useState({ name: "", mobile: "", college: "", department: "", year: "৩য় বর্ষ", session: "" });
  const [state, setState] = useState({ status: "", text: "" });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const waText = encodeURIComponent(
    `কুইজ প্রতিযোগিতা ২০২৭ রেজিস্ট্রেশন\nনাম: ${form.name}\nমোবাইল: ${form.mobile}\nকলেজ: ${form.college}\nবিভাগ: ${form.department}\nবর্ষ: ${form.year}\nসেশন: ${form.session}`
  );

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setState({ status: "", text: "" });
    try {
      const res = await fetch("/api/register", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) setState({ status: "ok", text: `রেজিস্ট্রেশন সম্পন্ন হয়েছে। আপনার সিরিয়াল নম্বর: ${data.serial}` });
      else setState({ status: "err", text: data.error || "রেজিস্ট্রেশন হয়নি। নিচের WhatsApp বাটনে তথ্য পাঠিয়ে দিন।" });
    } catch {
      setState({ status: "err", text: "সংযোগে সমস্যা হয়েছে। নিচের WhatsApp বাটনে তথ্য পাঠিয়ে দিন।" });
    }
    setBusy(false);
  }

  return (
    <main>
      <section className="hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO} alt="Protivas — Fly for your own dreams" />
        <br /><span className="tag">নতুন বছরের আগমন উপলক্ষে</span>
        <h1>কুইজ প্রতিযোগিতা ২০২৭</h1>
        <p>আয়োজনে: <b>Daily BMC</b></p>
        <p>সৌজন্যে: <b>প্রতিভাস BCS কোচিং সেন্টার</b>, বরিশাল</p>
        <p>তারিখ, সময় ও স্থান শীঘ্রই জানানো হবে</p>
      </section>

      <div className="wrap">
        <section className="prizes">
          <div className="prize"><span>১ম পুরস্কার</span><b>৳২,০০০</b><span>নগদ টাকা</span></div>
          <div className="prize"><span>২য় পুরস্কার</span><b>৳১,৫০০</b><span>নগদ টাকা</span></div>
          <div className="prize"><span>৩য় পুরস্কার</span><b>৳১,০০০</b><span>নগদ টাকা</span></div>
          <div className="prize"><span>৪র্থ–১০ম</span><b>৳৫০০</b><span>করে নগদ টাকা</span></div>
        </section>

        <section className="card">
          <h2>যা যা থাকছে</h2>
          <ul>
            <li>সকল অংশগ্রহণকারীর জন্য আকর্ষণীয় গিফট ও নাস্তা</li>
            <li>রেজিস্ট্রেশন শুধু <b>৩য় ও ৪র্থ বর্ষের</b> শিক্ষার্থীদের জন্য</li>
            <li>প্রতিভাস কোচিং সেন্টারে আর্থিকভাবে অসচ্ছল ছাত্র-ছাত্রীদের নামমাত্র ফীতে ভর্তির সুযোগ</li>
          </ul>
        </section>

        <section className="card" id="register">
          <h2>রেজিস্ট্রেশন করুন</h2>
          <form onSubmit={submit}>
            <label>পূর্ণ নাম<input required value={form.name} onChange={set("name")} placeholder="আপনার নাম" /></label>
            <label>মোবাইল নম্বর<input required value={form.mobile} onChange={set("mobile")} placeholder="01XXXXXXXXX" inputMode="tel" /></label>
            <label>কলেজ<input required value={form.college} onChange={set("college")} placeholder="কলেজের নাম" /></label>
            <label>বিভাগ<input required value={form.department} onChange={set("department")} placeholder="যেমন: মার্কেটিং" /></label>
            <label>বর্ষ
              <select value={form.year} onChange={set("year")}>
                <option>৩য় বর্ষ</option><option>৪র্থ বর্ষ</option>
              </select>
            </label>
            <label>সেশন<input value={form.session} onChange={set("session")} placeholder="যেমন: ২০২১-২২" /></label>
            <button disabled={busy}>{busy ? "পাঠানো হচ্ছে..." : "রেজিস্ট্রেশন জমা দিন"}</button>
            {state.text && <div className={`msg ${state.status}`}>{state.text}</div>}
            <a className="btn wa" target="_blank" rel="noreferrer" href={`https://wa.me/88${PHONES[0]}?text=${waText}`}>WhatsApp-এ তথ্য পাঠান</a>
          </form>
        </section>

        <section className="card">
          <h2>যোগাযোগ</h2>
          <div className="phones">
            {PHONES.map((p, i) => (
              <a key={p} href={`tel:+88${p}`}>{p}{i === 0 ? " (হটলাইন)" : ""}</a>
            ))}
          </div>
        </section>
      </div>
      <footer>Protivas — Fly for your own dreams<br />আয়োজনে Daily BMC • সৌজন্যে প্রতিভাস BCS কোচিং সেন্টার, বরিশাল</footer>
    </main>
  );
}
