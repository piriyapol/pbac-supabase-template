import localFont from 'next/font/local';
import "./globals.css";

const promptFont = localFont({
  src: [
    {
      path: '../public/fonts/frontend/Prompt/Prompt-Light.ttf',
      weight: '300',
      style: 'normal',
    },
    {
      path: '../public/fonts/frontend/Prompt/Prompt-Regular.ttf',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../public/fonts/frontend/Prompt/Prompt-Medium.ttf',
      weight: '500',
      style: 'normal',
    },
    {
      path: '../public/fonts/frontend/Prompt/Prompt-SemiBold.ttf',
      weight: '600',
      style: 'normal',
    },
    {
      path: '../public/fonts/frontend/Prompt/Prompt-Bold.ttf',
      weight: '700',
      style: 'normal',
    },
  ],
  variable: '--font-prompt',
  display: 'swap',
});

export const metadata = {
  title: "PBAC Template",
  description: "Reusable authentication, authorization, and audit logging template",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${promptFont.variable} font-sans`}>
      <body className="bg-gray-50 text-gray-900 antialiased">
        {children}
      </body>
    </html>
  );
}
