import "./globals.css";
import { Roboto } from "next/font/google";
import { DatabaseProvider } from "@/components/providers/database-provider";
import { Toaster } from "sonner";

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["300", "400", "500", "700"],
  display: "swap",
});

export const metadata = {
  title: "YOUREKA by QUAZENTA",
  description:
    "A modern, responsive accounting suite inspired by Tally Prime with offline-ready IndexedDB storage.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="bg-slate-950">
      <body
        className={`${roboto.className} min-h-screen bg-slate-950 text-slate-100 antialiased`}
      >
        <DatabaseProvider>
          <Toaster richColors />
          {children}
        </DatabaseProvider>
      </body>
    </html>
  );
}
