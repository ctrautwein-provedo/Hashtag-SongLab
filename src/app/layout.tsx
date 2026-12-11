import type { Metadata } from "next";
import { SongLabProvider } from "@/context/SongLabContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

export const metadata: Metadata = {
  title: "#Hashtag SongLab – Gemeinsam Songs schreiben",
  description:
    "Kollaborative Songwriting-Plattform der Gemeindeband #Hashtag aus Leipzig-Stötteritz.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de" suppressHydrationWarning>
      <body className="min-h-screen font-sans">
        <ThemeProvider>
          <SongLabProvider>
            <AppShell>{children}</AppShell>
          </SongLabProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
