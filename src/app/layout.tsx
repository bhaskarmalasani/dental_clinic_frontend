import type { Metadata } from "next";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import { ShellGate } from "@/components/layout/ShellGate";
import { getLabName } from "@/config/lab";
import { LAB_BRANDING_BOOTSTRAP_SCRIPT } from "@/lib/labBranding";
import { MuiProvider } from "@/providers/mui-provider";
import { AuthProvider } from "@/providers/auth-provider";
import { LabBrandingProvider } from "@/providers/lab-branding-provider";
import { StoreProvider } from "@/store";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const labName = getLabName();

export const metadata: Metadata = {
  title: labName,
  description: `${labName} workshop management system`,
  icons: {
    icon: "/images/logo.png",
    apple: "/images/logo.png",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <Script id="lab-branding-bootstrap" strategy="beforeInteractive">
          {LAB_BRANDING_BOOTSTRAP_SCRIPT}
        </Script>
        <MuiProvider>
          <StoreProvider>
            <AuthProvider>
              <LabBrandingProvider>
                <ShellGate>{children}</ShellGate>
              </LabBrandingProvider>
            </AuthProvider>
          </StoreProvider>
        </MuiProvider>
      </body>
    </html>
  );
}
