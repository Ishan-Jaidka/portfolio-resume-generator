import type { CSSProperties } from 'react';
import { getPortfolioConfig } from '@/lib/portfolio';
import { MAIN_CONTENT_ID } from '@/components/Template/PageWrapper';
import { inter, newsreader, jetbrainsMono } from './fonts';
import './globals.css';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const config = getPortfolioConfig();
  const theme = {
    '--color-accent': config.theme.accent,
    '--color-accent-hover': config.theme.accentHover,
  } as CSSProperties;
  return <html lang="en" className={`${inter.variable} ${newsreader.variable} ${jetbrainsMono.variable}`} style={theme}>
    <body>
      <a href={`#${MAIN_CONTENT_ID}`} className="skip-link">Skip to content</a>
      <div className="site-wrapper">
        {children}
      </div>
    </body>
  </html>;
}
