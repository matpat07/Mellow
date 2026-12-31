import { Plus_Jakarta_Sans } from 'next/font/google';
import CartProvider from '@/components/CartProvider';
import AppShell from '@/components/AppShell';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-plus-jakarta-sans',
});

export const metadata = {
  title: 'Mellow — Thick Curd Bowls & PB&J Combos',
  description: 'Thick curd. Real fruit. 25g+ protein.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={plusJakartaSans.variable}>
      <body className="bg-[#ECE8E1]">
        <CartProvider>
          <AppShell>{children}</AppShell>
        </CartProvider>
      </body>
    </html>
  );
}