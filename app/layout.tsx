import "./globals.css";
import type { Metadata } from "next";

const title = "Veo 3.1 Ultra 8K Generator";
const description =
  "Craft 8K ultra-realistic cinematic videos powered by Google Veo 3.1 with advanced prompt controls, smart workflows, and instant preview orchestration.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    url: "https://agentic-5ee276ec.vercel.app",
    siteName: "Veo 3.1 Ultra 8K Generator",
    locale: "en_US",
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title,
    description
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
