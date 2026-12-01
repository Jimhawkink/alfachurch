import type { Metadata } from 'next';
import { Toaster } from 'react-hot-toast';
import './globals.css';

export const metadata: Metadata = {
  title: 'AlphaChurch — Super Church Management System',
  description: 'Complete Church Administration, Membership, Tithes & M-Pesa Giving, Pastoral Care, Sermons, Events & Mobile Portal',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <Toaster position="top-right" />
        {children}
      </body>
    </html>
  );
}
