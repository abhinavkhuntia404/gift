import type { Metadata } from 'next';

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
        'primary': '#B82924',
        'on-primary': '#FFF8EA',
        'primary-container': '#F5D5D2',
        'on-primary-container': '#4A0E0C',
        'secondary': '#215F38',
        'on-secondary': '#FFF8EA',
        'secondary-container': '#D8ECDC',
        'on-secondary-container': '#10351E',
        'tertiary': '#2B5D8A',
        'on-tertiary': '#FFF8EA',
        'tertiary-container': '#CEE3F2',
        'on-tertiary-container': '#142E45',
        'sunshine': '#E2B34B',
        'on-sunshine': '#26211D',
        'pink-paper': '#F7E3C6',
        'on-pink-paper': '#26211D',
        'mint-paper': '#D8ECDC',
        'on-mint-paper': '#163822',
        'sky-paper': '#CEE3F2',
        'on-sky-paper': '#183247',
        'surface': '#FFF8EA',
        'on-surface': '#26211D',
        'surface-container-low': '#FFF1D6',
        'surface-container': '#FCE5B8',
        'surface-container-high': '#E4F0F8',
        'outline': '#766A5D',
        'outline-variant': '#D6C9B4',
        'error': '#A62323',
        'on-error': '#FFF8EA',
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
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="https://cdn.tailwindcss.com?plugins=forms,container-queries" />
        <script
          id="tailwind-config"
          dangerouslySetInnerHTML={{ __html: tailwindConfigScript }}
        />
      </head>
      <body className="bg-surface text-on-surface font-body min-h-screen antialiased">
        {children}
      </body>
    </html>
  );
}
