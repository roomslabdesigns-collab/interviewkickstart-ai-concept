import type { Metadata } from "next";
import { Inter, Manrope } from "next/font/google";
import "./globals.css";
import { DisclaimerBar } from "@/components/DisclaimerBar";
import { Sidebar } from "@/components/Sidebar";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });

export const metadata: Metadata = {
  title: "InterviewKickstart",
  description: "Independent concept: six AI features across the upskilling journey, measured with evals.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${manrope.variable}`}>
      <body className="min-h-screen antialiased">
        <DisclaimerBar />
        <div className="lg:flex">
          <Sidebar />
          <div className="min-w-0 flex-1">
            <main>{children}</main>
            <footer className="mt-16 bg-navy-2 px-4 py-8 text-center text-sm text-white/75">
              <p className="font-heading font-bold text-white">InterviewKickstart</p>
              <p className="mt-1">Independent portfolio concept · not affiliated with Interview Kickstart · sample data only</p>
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}
