import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Grainpure Order Portal",
  description: "Role-based order and dispatch management",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
