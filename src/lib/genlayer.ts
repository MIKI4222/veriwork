import { createClient } from "genlayer-js";
import { studioDevnet } from "genlayer-js/chains";
import type { CalldataEncodable, Hash as GenLayerHash } from "genlayer-js/types";
import type { Address, Hash } from "viem";
import { explorer, judge, ledger, rpc } from "./config";

export const network = {
  ...studioDevnet,
  rpcUrls: { default: { http: [rpc] } },
  blockExplorers: { default: { name: "Studio Explorer", url: explorer } },
};
export const client = createClient({ chain: network, endpoint: rpc });
export type Provider = NonNullable<NonNullable<Parameters<typeof createClient>[0]>["provider"]>;
export type Args = CalldataEncodable[];

export async function read<T>(address: Address, functionName: string, args: Args = []) {
  return await client.readContract({ address, functionName, args }) as T;
}

export type Milestone = {
  id: number | bigint; project_name: string; task_description: string;
  expected_deliverable: string; acceptance_criteria: string[]; reference_url: string;
  creator: string; executor: string; deadline: number | bigint;
  submission_count: number | bigint; max_submissions: number | bigint; status: string;
};
export type Incident = {
  id: string; service: string; owner: string; incident_urls: string[];
  period_start: string; period_end: string; allowed_downtime_seconds: number; assessment_count: number;
};
export const milestones = {
  count: () => read<number | bigint>(judge, "get_milestone_count"),
  get: (id: bigint) => read<Milestone>(judge, "get_milestone", [id]),
};
export const cases = {
  count: () => read<number | bigint>(ledger, "get_case_count"),
  id: (index: number) => read<string>(ledger, "get_case_id", [index]),
  get: async (id: string) => JSON.parse(await read<string>(ledger, "get_case", [id])) as Incident,
  assessment: async (id: string, number: number) =>
    JSON.parse(await read<string>(ledger, "get_assessment", [id, number])) as Record<string, unknown>,
};
export function sameAddress(a: string | undefined, b: string) {
  return Boolean(a && a.toLowerCase() === b.toLowerCase());
}
export function explain(error: unknown) {
  if (!(error instanceof Error)) return String(error);
  if (/4001|user rejected|user denied/i.test(error.message)) return "The wallet request was rejected.";
  return ("shortMessage" in error && typeof error.shortMessage === "string" ? error.shortMessage : error.message)
    .replace(/^.*\[EXPECTED\]\s*/s, "").slice(0, 750);
}
export function dump(value: unknown) {
  return JSON.stringify(value, (_, field) => typeof field === "bigint" ? field.toString() : field, 2);
}
export async function send(provider: Provider, account: Address, address: Address, functionName: string, args: Args) {
  const wallet = createClient({ chain: network, endpoint: rpc, provider, account });
  const call = { address, functionName, args };
  const policy = await client.getCurrentFeePolicy();
  const quote = policy.enabled ? await wallet.estimateTransactionFeesForWrite(call) : undefined;
  const fees = quote && { distribution: quote.distribution, feeValue: quote.feeValue };
  const hash: unknown = await wallet.writeContract({ ...call, fees });
  if (typeof hash !== "string" || !/^0x[0-9a-f]{64}$/i.test(hash)) {
    throw new Error("The SDK did not return a transaction ID.");
  }
  return hash as Hash;
}
export async function finalize(hash: Hash) {
  const receipt = await client.waitForFinalization({ hash: hash as GenLayerHash, interval: 3000, retries: 45 });
  const result = receipt.txExecutionResultName;
  if (!result || !["SUCCESS", "FINISHED_WITH_RETURN"].includes(result)) {
    throw new Error("Transaction finalized with execution result: " + (result ?? "unconfirmed"));
  }
}
