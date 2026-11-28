import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MediTrail — Your Health. Your History. Everywhere.",
  description: "MediTrail demo — your health, your history, everywhere. Sign in or register to explore the demo workspaces.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
