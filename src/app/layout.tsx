import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import './globals.css';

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
      style={
        {
          '--font-body': '"Be Vietnam Pro", system-ui, sans-serif',
          '--font-playfair': '"Playfair Display", Georgia, serif',
          '--font-lora': '"Lora", Georgia, serif',
          '--font-jakarta': '"Plus Jakarta Sans", sans-serif',
          '--font-merriweather': '"Merriweather", Georgia, serif',
          '--font-space-grotesk': '"Space Grotesk", sans-serif',
          '--font-cormorant': '"Cormorant Garamond", Georgia, serif',
          '--font-bricolage': '"Bricolage Grotesque", sans-serif',
          '--font-onest': '"Onest", sans-serif',
          '--font-eb-garamond': '"EB Garamond", Georgia, serif',
          '--font-cinzel': '"Cinzel", Georgia, serif',
          '--font-shippori-mincho': '"Shippori Mincho B1", serif',
        } as CSSProperties
      }
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&family=Bricolage+Grotesque:wght@500;600;700;800&family=Cinzel:wght@400..700&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600;1,700&family=EB+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600;1,700&family=Lora:wght@400;500;600;700&family=Merriweather:ital,wght@0,400;0,700;1,400&family=Onest:wght@400;500;600;700&family=Playfair+Display:wght@500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Shippori+Mincho+B1:wght@400;500;600;700;800&family=Space+Grotesk:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
