import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "How Well Do You Know Me?",
  description: "A dark social horror party game where friends guess how well they know each other.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full bg-void text-bone">
        <div className="app-shell">
          {children}
        </div>
      </body>
    </html>
  );
}
