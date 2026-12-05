import type { Metadata } from 'next';
import Script from 'next/script';

export const metadata: Metadata = {
  title: 'Christmas Card for Rhiannon — From Abhinav',
  description: 'A handmade digital Christmas card with three wishes for Santa.',
};

const tailwindConfigScript = `
globalThis.tailwind = globalThis.tailwind || {};
globalThis.tailwind.config = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'primary': '#C92020',
        'on-primary': '#FFFFFF',
        'primary-container': '#FFDAD6',
        'on-primary-container': '#410002',
        'secondary': '#1B7A34',
        'on-secondary': '#FFFFFF',
        'secondary-container': '#D3F9D8',
        'on-secondary-container': '#0B3D16',
        'tertiary': '#1565C0',
        'on-tertiary': '#FFFFFF',
        'tertiary-container': '#D0EBFF',
        'on-tertiary-container': '#0E2A47',
        'sunshine': '#FFD43B',
        'on-sunshine': '#26211D',
        'pink-paper': '#FFD6E0',
        'on-pink-paper': '#26211D',
        'mint-paper': '#D3F9D8',
        'on-mint-paper': '#14361B',
        'sky-paper': '#D0EBFF',
        'on-sky-paper': '#132B42',
        'surface': '#FFF9E8',
        'on-surface': '#26211D',
        'surface-container-low': '#FFF3D1',
        'surface-container': '#FFE8B3',
        'surface-container-high': '#E8F5FE',
        'outline': '#7A6F66',
        'outline-variant': '#D9CEBC',
        'error': '#BA1A1A',
        'on-error': '#FFFFFF',
      },
      borderRadius: {
        'sm': '6px',
        'DEFAULT': '12px',
        'md': '16px',
        'lg': '24px',
        'xl': '32px',
        'full': '9999px',
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '16px',
        'gutter-lg': '24px',
        'gutter-xl': '32px',
        'section': '48px',
        'page-margin': '24px',
      },
      fontFamily: {
        'display': ['"Englebert"', 'sans-serif'],
        'headline': ['"Englebert"', 'sans-serif'],
        'body': ['"Capriola"', 'sans-serif'],
        'label': ['"Capriola"', 'sans-serif'],
        'mono': ['"Spline Sans Mono"', 'monospace'],
      },
      fontSize: {
        'display-lg': ['48px', { lineHeight: '56px', letterSpacing: '0.5px', fontWeight: '400' }],
        'display-lg-mobile': ['32px', { lineHeight: '38px', letterSpacing: '0.25px', fontWeight: '400' }],
        'headline-lg': ['36px', { lineHeight: '44px', letterSpacing: '0.25px', fontWeight: '400' }],
        'headline-lg-mobile': ['28px', { lineHeight: '34px', letterSpacing: '0.2px', fontWeight: '400' }],
        'headline-md': ['28px', { lineHeight: '34px', letterSpacing: '0.15px', fontWeight: '400' }],
        'headline-sm': ['22px', { lineHeight: '28px', letterSpacing: '0.1px', fontWeight: '400' }],
        'body-lg': ['18px', { lineHeight: '28px', letterSpacing: '0px', fontWeight: '400' }],
        'body-md': ['16px', { lineHeight: '24px', letterSpacing: '0px', fontWeight: '400' }],
        'body-sm': ['14px', { lineHeight: '20px', letterSpacing: '0.1px', fontWeight: '400' }],
        'label-lg': ['16px', { lineHeight: '22px', letterSpacing: '0.25px', fontWeight: '400' }],
        'label-md': ['14px', { lineHeight: '18px', letterSpacing: '0.25px', fontWeight: '400' }],
        'label-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.3px', fontWeight: '400' }],
        'mono-lg': ['32px', { lineHeight: '38px', letterSpacing: '-0.5px', fontWeight: '700' }],
        'mono-md': ['20px', { lineHeight: '26px', letterSpacing: '0px', fontWeight: '700' }],
      },
    },
  },
};
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Capriola&family=Englebert&family=Spline+Sans+Mono:wght@700&display=swap"
          rel="stylesheet"
        />
        <Script
          src="https://cdn.tailwindcss.com?plugins=forms,container-queries"
          strategy="beforeInteractive"
        />
        <Script id="tailwind-config" strategy="beforeInteractive">
          {tailwindConfigScript}
        </Script>
      </head>
      <body className="bg-surface text-on-surface font-body min-h-screen antialiased">
        {children}
      </body>
    </html>
  );
}
