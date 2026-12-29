import "./globals.css";

export const metadata = {
  title: "কুইজ প্রতিযোগিতা ২০২৭ | প্রতিভাস BCS কোচিং সেন্টার",
  description: "Daily BMC-এর আয়োজনে, প্রতিভাস BCS কোচিং সেন্টারের সৌজন্যে নতুন বছরের কুইজ প্রতিযোগিতা ২০২৭। রেজিস্ট্রেশন শুধু ৩য় ও ৪র্থ বর্ষের শিক্ষার্থীদের জন্য।",
};

export default function RootLayout({ children }) {
  return (
    <html lang="bn">
      <body>{children}</body>
    </html>
  );
}
