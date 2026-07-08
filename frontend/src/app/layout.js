/* frontend/src/app/layout.js */

import './globals.css';

export const metadata = {
  title: 'ChronoVault – Digital Time Capsule',
  description: 'Preserve memories today and unlock them in the future. ChronoVault is a secure, premium digital time capsule featuring animated countdowns, galleries, and timelines.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="dark">
      <head>
        <meta charSet="UTF-8" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>
        
        <div className="ambient-blob blob-1"></div>
        <div className="ambient-blob blob-2"></div>
        <div className="ambient-blob blob-3"></div>

        <canvas id="confetti-canvas"></canvas>

        {children}

      </body>
    </html>
  );
}
