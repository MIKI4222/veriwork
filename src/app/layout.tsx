import type { Metadata } from "next";
import { Navigation, WalletProvider } from "@/components/wallet";
import "./style.css";

export const metadata: Metadata = {
  title: { default: "VeriWork | GenLayer", template: "%s | VeriWork" },
  description: "Verify digital deliverables and downtime reports through GenLayer consensus.",
};

export default function Layout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="en"><body><WalletProvider><Navigation/><main>{children}</main>
    <footer><strong>VeriWork</strong><span>Digital work verification · GenLayer Studio</span></footer>
  </WalletProvider></body></html>;
}