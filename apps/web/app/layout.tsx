import type { Metadata } from "next";
import { SessionProvider } from "@/features/auth/use-session";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { fontBody, fontDisplay } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Diff",
  description: "Modern Multi-Vendor Commerce Platform",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${fontBody.variable} ${fontDisplay.variable}`}>
        <ThemeProvider>
          <SessionProvider>
            {children}
            <Toaster
              position="top-right"
              richColors
              closeButton
              duration={3000}
            />
          </SessionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
