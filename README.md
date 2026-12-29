# কুইজ প্রতিযোগিতা ২০২৭ — Protivas BCS Coaching Centre

Next.js website + registration form. আয়োজনে Daily BMC, সৌজন্যে প্রতিভাস BCS কোচিং সেন্টার, বরিশাল।

- পুরস্কার: ১ম ৳২,০০০, ২য় ৳১,৫০০, ৩য় ৳১,০০০, ৪র্থ–১০ম ৳৫০০ করে
- রেজিস্ট্রেশন শুধু ৩য় ও ৪র্থ বর্ষের শিক্ষার্থীদের জন্য
- তারিখ, সময়, স্থান ও রেজিস্ট্রেশনের শেষ তারিখ এখনো ঘোষণা হয়নি — সাইটে "শীঘ্রই জানানো হবে" লেখা আছে

## Run

```bash
npm install
npm run dev
```

## Environment

`.env.local` এ বসান (`.env.example` দেখুন):

- `MONGODB_URI` — থাকলে রেজিস্ট্রেশন MongoDB-তে জমা হয়, সিরিয়াল নম্বর দেয়; না থাকলে form WhatsApp-এ তথ্য পাঠাতে বলে
- `ADMIN_PASSWORD` — `/admin?key=...` তালিকা দেখার জন্য
