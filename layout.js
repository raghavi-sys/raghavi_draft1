// app/layout.js - Next.js Root Layout for SCE Fresher Hub

import './globals.css';

export const metadata = {
  title: 'SCE Fresher Hub - Student POV Campus',
  description: 'An interactive 3D retro campus walker, student-POV survival guide, and anonymous board for Saranathan College of Engineering freshers.',
  viewport: 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
