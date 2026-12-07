import type { Metadata } from 'next';
import {
  Be_Vietnam_Pro,
  Bricolage_Grotesque,
  Cinzel,
  Cormorant_Garamond,
  EB_Garamond,
  Lora,
  Merriweather,
  Onest,
  Playfair_Display,
  Plus_Jakarta_Sans,
  Shippori_Mincho_B1,
  Space_Grotesk,
} from 'next/font/google';
import './globals.css';

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-body',
});

const playfairDisplay = Playfair_Display({
  subsets: ['latin', 'vietnamese'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-playfair',
});

const lora = Lora({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-lora',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
});

const merriweather = Merriweather({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '700'],
  variable: '--font-merriweather',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-space-grotesk',
});

const cormorantGaramond = Cormorant_Garamond({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
});

const bricolageGrotesque = Bricolage_Grotesque({
  subsets: ['latin', 'vietnamese'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-bricolage',
});

const onest = Onest({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-onest',
});

const ebGaramond = EB_Garamond({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-eb-garamond',
});

const cinzel = Cinzel({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-cinzel',
});

const shipporiMincho = Shippori_Mincho_B1({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-shippori-mincho',
});

export const metadata: Metadata = {
  title: 'AI Portfolio Factory | DOCX Assignment-to-Portfolio Builder',
  description:
    'Chuyển đổi file .docx bài tập thành Website Portfolio cá nhân chuẩn thẩm mỹ Canva với bộ máy tóm tắt AI và hình ảnh minh họa kép thông minh.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${beVietnamPro.variable} ${playfairDisplay.variable} ${lora.variable} ${plusJakarta.variable} ${merriweather.variable} ${spaceGrotesk.variable} ${cormorantGaramond.variable} ${bricolageGrotesque.variable} ${onest.variable} ${ebGaramond.variable} ${cinzel.variable} ${shipporiMincho.variable}`}
    >
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
