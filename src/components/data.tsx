"use client";

import { useEffect, useState } from "react";
import type { Address, Hash } from "viem";
import { chainId, explorer } from "@/lib/config";
import { explain, finalize, send, type Args } from "@/lib/genlayer";
import { ethereum, useWallet } from "./wallet";

export function useData<T>(load: () => Promise<T>, revision: number) {
  const [state, setState] = useState<{value?: T; error?: string}>({});
  useEffect(() => {
    let active = true;
    void load().then(value => {
      if (active) setState({value});
    }, error => {
      if (active) setState(current => ({...current, error: explain(error)}));
    });
    return () => { active = false; };
  }, [load, revision]);
  return state;
}

type Tx = { step: number; hash?: Hash; error?: string };
export function useTransaction(refresh: () => void) {
  const {account, chain} = useWallet();
  const [tx, setTx] = useState<Tx>();
  const ready = Boolean(account && chain === chainId);
  const busy = Boolean(tx && tx.step < 3 && !tx.error);

  async function track(hash: Hash) {
    setTx({step:2, hash});
    try {
      await finalize(hash);
      setTx({step:3, hash});
      refresh();
    } catch (error) {
      setTx({step:2, hash, error:explain(error)});
      refresh();
    }
  }
  async function run(address: Address, method: string, args: Args) {
    const provider = ethereum();
    if (!ready || !account || !provider || busy) return;
    setTx({step:0});
    try {
      const hash = await send(provider, account, address, method, args);
      await track(hash);
    } catch (error) {
      setTx({step:0, error:explain(error)});
    }
  }
  return {tx, run, ready, busy, track};
}
export function Tracker({transaction}: {transaction: ReturnType<typeof useTransaction>}) {
  const {tx, track} = transaction;
  if (!tx) return null;
  return <section className="panel section" aria-live="polite">
    <h2>GenLayer transaction</h2>
    <ol className="track">
      {["Wallet signature", "Transaction submitted", "Validator consensus", "Finalized"].map((label, i) =>
        <li key={label} aria-current={tx.step === i && !tx.error ? "step" : undefined}>{i < tx.step || tx.step === 3 ? "✓ " : ""}{label}</li>)}
    </ol>
    {tx.hash && <a className="mono" href={explorer + "/tx/" + tx.hash}>{tx.hash}</a>}
    {tx.step === 2 && !tx.error && <div><progress className="consensus-progress" aria-label="Waiting for finalization"/><p className="pending">Waiting for finalization. When evaluating evidence, validators independently check the web sources.</p></div>}
    {tx.error && <p className="error" role="alert">{tx.error}</p>}
    {tx.error && tx.hash && <button onClick={() => track(tx.hash!)}>Check this transaction again</button>}
  </section>;
}

export function Feedback({error, loading}: {error?: string; loading?: boolean}) {
  if (error) return <p className="error" role="alert">{error}</p>;
  return loading ? <p role="status" className="muted">Loading GenLayer data…</p> : null;
}
export function field(data: FormData, key: string) {
  return String(data.get(key) ?? "").trim();
}
