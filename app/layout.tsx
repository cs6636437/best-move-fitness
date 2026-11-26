import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BEST — stronger, every day",
  description: "Plan your workouts and track your progress",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
