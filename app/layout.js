import "./globals.css";
import { getCurrentUser } from "@/lib/auth";

export const metadata = {
  title: "Study",
  description: "Daily study execution dashboard generated from syllabus and monthly execution plans."
};

export default async function RootLayout({ children }) {
  const user = await getCurrentUser();

  return (
    <html lang="en" className={user?.darkMode ? "dark" : ""} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
