import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";

// One font for everything. The "wdth" axis lets headlines be a little wider than normal text.
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });

// Saved choice first, otherwise the computer's setting. Same logic as startingTheme() in components/theme-toggle.tsx.
const themeScript = `(function(){var t;try{t=localStorage.getItem("theme")}catch(e){}if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t})()`;

export const metadata: Metadata = {
  title: "ForgeSpace",
  description: "Turn software ideas into clear plans. Free, bring your own AI key.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${archivo.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Runs before the page is painted, so the right theme shows with no flash. */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
