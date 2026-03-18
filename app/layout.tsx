import type { Metadata } from "next";
import { EB_Garamond } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import { PageTracker } from "@/app/components/PageTracker";
import { BookmarksProvider } from "@/app/context/BookmarksContext";
import { FilterProvider } from "@/app/context/FilterContext";
import "./globals.css";

const ebGaramond = EB_Garamond({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Cursor Curious",
  description: "A clean, markdown-powered blog for developers",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={ebGaramond.className}>
        <BookmarksProvider>
          <FilterProvider>
            <PageTracker>{children}</PageTracker>
            <Analytics />
          </FilterProvider>
        </BookmarksProvider>
      </body>
    </html>
  );
}
