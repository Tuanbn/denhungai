import type {Metadata} from 'next';
import { Inter, Cormorant_Garamond } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin', 'vietnamese'], variable: '--font-sans' });
const cormorantGaramond = Cormorant_Garamond({ 
  subsets: ['latin', 'vietnamese'], 
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-serif' 
});

export const metadata: Metadata = {
  title: 'Trợ lý ảo du lịch Đền Hùng',
  description: 'Trò chuyện hướng dẫn trực tiếp với AI về Di tích lịch sử Đền Hùng.',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="vi">
      <body suppressHydrationWarning className={`${inter.variable} ${cormorantGaramond.variable} font-sans bg-[#FDFBF7] text-[#2C2C24]`}>{children}</body>
    </html>
  );
}
