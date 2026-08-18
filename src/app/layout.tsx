import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "SmartBill",
  description: "Shared Fund & Bill Splitting App",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col bg-background text-foreground overflow-x-hidden">
        <div className="flex-1 w-full relative">
          {children}
        </div>
        <Toaster />
      </body>
    </html>
  );
}
