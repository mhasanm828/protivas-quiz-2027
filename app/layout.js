import "./globals.css";

export const metadata = {
  title: "Quiz Competition 2027 | Protivas BCS Coaching Centre",
  description: "New Year Quiz Competition 2027 for BM College students, organised by Daily BMC and sponsored by Protivas BCS Coaching Centre, Barishal. Registration open for 3rd and 4th year students.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
