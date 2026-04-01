import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Drive Pool - Unified Cloud Storage",
  description: "Connect and manage multiple Google Drive accounts as a unified cloud storage system. Pool storage across accounts and bypass the 15GB limit.",
  keywords: ["Google Drive", "Cloud Storage", "File Management", "Drive Pool"],
  authors: [{ name: "Drive Pool" }],
  icons: {
    icon: "/logo.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="light">
      <body
        className={`${inter.variable} font-sans antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster 
          position="bottom-right" 
          toastOptions={{
            style: {
              background: 'oklch(1 0 0)',
              border: '1px solid oklch(0.91 0.01 250)',
              borderRadius: '0.75rem',
              boxShadow: '0 10px 40px -10px oklch(0 0 0 / 0.1)',
            },
          }}
        />
      </body>
    </html>
  );
}
