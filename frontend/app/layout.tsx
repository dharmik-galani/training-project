import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";

export const metadata: Metadata = {
  title: "ALGOX — AI-Powered Skill Intelligence & Adaptive Learning Platform",
  description:
    "Smart India Hackathon 2026 (PS 26101) — Competency Gap Identification, Personalized iGOT Karmayogi & NSSTA Training, and Automated Assessment for India's Official Statistical System.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
