import type { Metadata } from "next";
import { Navigation, WalletProvider } from "@/components/wallet";
import "./style.css";

export const metadata: Metadata = {
  title: { default: "VeriWork | GenLayer", template: "%s | VeriWork" },
  description: "Проверка цифровых работ и отчётов о простоях через консенсус GenLayer.",
};

export default function Layout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="ru"><body><WalletProvider><Navigation/><main>{children}</main>
    <footer><strong>VeriWork</strong><span>Проверка цифровых работ · GenLayer Studio</span></footer>
  </WalletProvider></body></html>;
}