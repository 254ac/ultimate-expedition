import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Ultimate Expedition | Discover. Explore. Experience.", description: "Explore Kenya with memorable tours, local experiences and responsible travel." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
 return <html lang="en"><body>{children}</body></html>;
}
