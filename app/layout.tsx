import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Chat",
  description: "A ChatGPT-style chat interface built with Next.js",
};

// Runs before the page paints, so there is no flash of the wrong theme.
// Saved choice first, dark otherwise.
const themeScript = `
(function () {
  var theme = "dark";
  try {
    var saved = window.localStorage.getItem("theme");
    if (saved === "light" || saved === "dark") theme = saved;
  } catch (e) {}
  document.documentElement.setAttribute("data-theme", theme);
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="bg-surface text-textPrimary antialiased">
        {children}
      </body>
    </html>
  );
}