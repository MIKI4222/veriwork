"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { createContext, useContext, useEffect, useState } from "react";
import { isAddress, toHex, type Address } from "viem";
import { chainId } from "@/lib/config";
import { explain, network, type Provider } from "@/lib/genlayer";

const ethereum = () => (window as Window & {ethereum?: Provider}).ethereum;
const readAccount = (value: unknown): Address | undefined => {
  if (!Array.isArray(value)) return;
  const first: unknown = value[0];
  if (typeof first === "string" && isAddress(first, {strict:false})) return first;
};
const walletContext = createContext<{account?: Address; chain?: number}>({});
export const useWallet = () => useContext(walletContext);
export { ethereum };

export function WalletProvider({children}: {children: React.ReactNode}) {
  const [account, setAccount] = useState<Address>();
  const [chain, setChain] = useState<number>();
  useEffect(() => {
    const provider = ethereum();
    if (!provider) return;
    let active = true;
    const onAccounts = (value: unknown) => setAccount(readAccount(value));
    const onChain = (value: unknown) => setChain(Number(value));
    void provider.request({method:"eth_accounts"}).then((value: unknown) => { if (active) onAccounts(value); }).catch(() => {});
    void provider.request({method:"eth_chainId"}).then((value: unknown) => { if (active) onChain(value); }).catch(() => {});
    provider.on?.("accountsChanged", onAccounts);
    provider.on?.("chainChanged", onChain);
    return () => {
      active = false;
      provider.removeListener?.("accountsChanged", onAccounts);
      provider.removeListener?.("chainChanged", onChain);
    };
  }, []);
  return <walletContext.Provider value={{account, chain}}>{children}</walletContext.Provider>;
}

export function Navigation() {
  const {account, chain} = useWallet();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function connect() {
    setBusy(true);
    setError("");
    try {
      const provider = ethereum();
      if (!provider) throw new Error("Open VeriWork in a browser with an EIP-1193 wallet.");
      if (!account) await provider.request({method:"eth_requestAccounts"});
      const current = Number(await provider.request({method:"eth_chainId"}));
      if (current === chainId) return;
      const params = [{chainId:toHex(chainId)}];
      try {
        await provider.request({method:"wallet_switchEthereumChain", params});
      } catch (error) {
        if (typeof error !== "object" || error === null || !("code" in error) || error.code !== 4902) throw error;
        await provider.request({method:"wallet_addEthereumChain", params:[{
          chainId: toHex(chainId), chainName: network.name, nativeCurrency: network.nativeCurrency,
          rpcUrls: network.rpcUrls.default.http, blockExplorerUrls:[network.blockExplorers.default.url],
        }]});
        await provider.request({method:"wallet_switchEthereumChain", params});
      }
    } catch (error) {
      setError(explain(error));
    } finally {
      setBusy(false);
    }
  }
  return <header><nav aria-label="Main navigation">
    <Link href="/" className="brand"><ShieldCheck size={24}/>VeriWork</Link>
    <Link href="/workspace">Milestones</Link><Link href="/treasury">SLA Ledger</Link><Link href="/docs">Documentation</Link>
    <div className="row wallet"><span className={chain === chainId ? "good" : "muted"}>
      {chain === chainId ? "Studio Next" : account ? "Wrong network" : "Wallet disconnected"}</span>
      {account && chain === chainId ?
        <span className="mono" title={account}>{account.slice(0,6)}…{account.slice(-4)}</span> :
        <button disabled={busy} onClick={connect}>{account ? "Switch network" : "Connect wallet"}</button>}
    </div>
    {error && <span className="error" role="alert">{error}</span>}
  </nav></header>;
}
