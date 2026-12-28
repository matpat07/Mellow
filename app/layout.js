export const metadata = {
  title: 'Mellow',
  description: 'Thick curd. Real fruit. 25g+ protein.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}