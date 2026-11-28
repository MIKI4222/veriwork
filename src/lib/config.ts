import type { Address } from "viem";

export const judge = (process.env.NEXT_PUBLIC_JUDGE_ADDRESS || "0xbE35284A359C6C21d8Dc258903abE6aEca7607f8") as Address;
export const ledger = (process.env.NEXT_PUBLIC_LEDGER_ADDRESS || "0x864236bEFF5762Ef809e3ed3F163F3df03EB56C8") as Address;
export const rpc = process.env.NEXT_PUBLIC_GENLAYER_RPC_URL || "https://studio-dev.genlayer.com/api";
export const explorer = (process.env.NEXT_PUBLIC_GENLAYER_EXPLORER_URL || "https://explorer-studio-next.genlayer.com").replace(/\/$/, "");
export const chainId = 61997;