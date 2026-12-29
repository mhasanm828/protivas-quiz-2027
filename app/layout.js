import "./globals.css";

const SITE = "https://protivas.nubd.site";
export const metadata = {
  metadataBase: new URL(SITE),
  title: "Quiz Competition 2027 — BM College | Daily BMC & Protivas BCS Coaching Centre",
  description: "Quiz Competition 2027 for BM College 2nd, 3rd and 4th year students, organised by Daily BMC and sponsored by Protivas BCS Coaching Centre, Barishal. Cash prizes Tk 2,000, Tk 1,500, Tk 1,000 and Tk 500. Register online with your NU registration number.",
  keywords: ["Quiz Competition 2027", "BM College quiz", "Daily BMC", "Protivas BCS Coaching Centre", "Barishal quiz competition", "NU students quiz", "Government Brojomohun College", "quiz registration Bangladesh"],
  alternates: { canonical: "/" },
  openGraph: {
    title: "Quiz Competition 2027 — BM College",
    description: "Cash prizes up to Tk 2,000. BM College 2nd, 3rd & 4th year students, register online now. Organised by Daily BMC, sponsored by Protivas BCS Coaching Centre, Barishal.",
    url: SITE, siteName: "Quiz Competition 2027", locale: "en_BD", type: "website",
  },
  twitter: { card: "summary_large_image", title: "Quiz Competition 2027 — BM College", description: "Cash prizes up to Tk 2,000. Register online with your NU registration number." },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }) {
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Event",
    name: "Quiz Competition 2027",
    description: "Quiz competition for BM College 2nd, 3rd and 4th year students with cash prizes.",
    startDate: "2027-01-08",
    eventStatus: "https://schema.org/EventScheduled",
    location: { "@type": "Place", name: "Government Brojomohun College, Barishal", address: "Barishal, Bangladesh" },
    organizer: { "@type": "Organization", name: "Daily BMC" },
    sponsor: { "@type": "Organization", name: "Protivas BCS Coaching Centre, Barishal" },
    url: SITE,
  };
  return (
    <html lang="en">
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        {children}
      </body>
    </html>
  );
}
