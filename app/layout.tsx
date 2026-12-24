import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { backdrops } from "@/lib/look";
import "./globals.css";

// One font for everything. The "wdth" axis lets headlines be a little wider than normal text.
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });

// Theme, background and movement: the saved choice first, otherwise the computer's setting. Same logic as putLookBack() in lib/look.ts.
const lookScript = `(function(){var d=document.documentElement.dataset,s={};try{["theme","backdrop","moves"].forEach(function(n){s[n]=localStorage.getItem(n)})}catch(e){}
d.theme=s.theme==="light"||s.theme==="dark"?s.theme:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
d.backdrop=${JSON.stringify(backdrops.map(({ id }) => id))}.indexOf(s.backdrop)<0?"forge":s.backdrop;
d.moves=s.moves||(matchMedia("(prefers-reduced-motion: reduce)").matches?"no":"yes")})()`;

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
        {/* Runs before the page is painted, so the right look shows with no flash. */}
        <script dangerouslySetInnerHTML={{ __html: lookScript }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
