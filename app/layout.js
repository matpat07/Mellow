import { Antonio, Mirza, Montserrat } from 'next/font/google';
import CartProvider from '@/components/CartProvider';
import AppShell from '@/components/AppShell';
import './globals.css';

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-montserrat',
});

const mirza = Mirza({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-mirza',
});

const antonio = Antonio({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-antonio',
});

export const metadata = {
  title: 'Mellow — Thick Curd Bowls & PB&J Combos',
  description: 'Thick curd. Real fruit. 25g+ protein.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${montserrat.variable} ${mirza.variable} ${antonio.variable}`}>
      <body className="bg-[#ECE8E1]">
        <CartProvider>
          <AppShell>{children}</AppShell>
        </CartProvider>
      </body>
    </html>
  );
}