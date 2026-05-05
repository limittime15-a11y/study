import "./globals.css";

export const metadata = {
  title: "Study",
  description: "Daily study execution dashboard generated from syllabus and monthly execution plans."
};

export default async function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
