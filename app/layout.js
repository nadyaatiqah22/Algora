import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import PullToRefresh from "@/components/PullToRefresh";

export const metadata = {
  title: "ALGORA | Asesmen Berpikir Komputasional Adaptif",
  description:
    "Platform Asesmen Computational Thinking Adaptif dengan AI Scaffolding & Diagnostik Intervensi Guru",
  icons: {
    icon: "/logo1.png",
    apple: "/logo1.png",
  },
};

const themeInitScript = `
(function(){
  try {
    var saved = localStorage.getItem('algora_theme');
    var theme = (saved === 'dark' || saved === 'light') ? saved : 'light';
    document.documentElement.setAttribute('data-theme', theme);
  } catch (e) {}
})();
`;

export default function RootLayout({ children }) {
  return (
    <html lang="id" data-theme="light" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700;9..144,800&family=JetBrains+Mono:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-screen algora-ambient-bg flex flex-col justify-between antialiased"
      >
        <ThemeProvider>
          <PullToRefresh />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
