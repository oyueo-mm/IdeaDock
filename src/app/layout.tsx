import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
// Metadata icon URLs are not prefixed with next.config basePath; the manifest
// link is generated from app/manifest.ts and is prefixed automatically.
const description =
  "떠오른 생각을 한 줄로 기록하고, 차근차근 완성하는 나만의 아이디어 작업 공간.";
export const metadata: Metadata = {
  title: "IdeaDock · 아이디어가 머무는 곳",
  description,
  applicationName: "IdeaDock",
  openGraph: {
    title: "IdeaDock · 아이디어가 머무는 곳",
    description,
    type: "website",
    locale: "ko_KR",
    url: "https://oyueo-mm.github.io/IdeaDock/",
    images: [
      {
        url: "https://oyueo-mm.github.io/IdeaDock/og.png",
        width: 1280,
        height: 640,
        alt: "IdeaDock 작업 공간",
      },
    ],
  },
  twitter: { card: "summary_large_image" },
  icons: {
    icon: [
      { url: "/IdeaDock/icons/icon.svg", type: "image/svg+xml" },
      {
        url: "/IdeaDock/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
    ],
    apple: "/IdeaDock/icons/apple-touch-icon.png",
  },
};
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#14171c" },
  ],
};
// Sets the saved theme before the first paint, so dark mode never flashes white.
const theme = `try{var t=localStorage.getItem("ideadock:theme");document.documentElement.dataset.theme=t==="light"||t==="dark"?t:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}catch(e){}`;
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: theme }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
