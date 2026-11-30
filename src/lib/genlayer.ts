import { createClient } from "genlayer-js";
import { studioDevnet } from "genlayer-js/chains";
import type { CalldataEncodable, Hash as GenLayerHash, TransactionHashVariant } from "genlayer-js/types";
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

export async function read<T>(address: Address, functionName: string, args: Args = [], transactionHashVariant?: TransactionHashVariant) {
  return await client.readContract({ address, functionName, args, transactionHashVariant }) as T;
}

export type Milestone = {
  id: number | bigint; project_name: string; task_description: string;
  expected_deliverable: string; acceptance_criteria: string[]; reference_url: string;
  creator: string; executor: string; deadline: number | bigint;
  submission_count: number | bigint; max_submissions: number | bigint; status: string;
};
export type Submission = {
  attempt: number | bigint; submitter: string; evidence_url: string;
  explanation: string; supplementary_url: string; submitted_at: string;
  evaluation_runs: number | bigint; status: string;
};
export type CriterionResult = {criterion: string; status: "PASS" | "FAIL" | "UNCLEAR"; explanation: string};
export type Verification = {
  attempt: number | bigint; run: number | bigint; evaluator: string; decision: string;
  evidence_accessible: boolean; evidence_relevant: boolean; deliverable_present: boolean;
  evidence_sufficient: boolean; criteria_results: CriterionResult[]; evidence_summary: string;
  missing_items: string[]; unverified_claims: string[];
  confidence: number | bigint; verified_at: string; verification_status: string;
};
export type Incident = {
  id: string; service: string; owner: string; incident_urls: string[];
  period_start: string; period_end: string; allowed_downtime_seconds: number; assessment_count: number;
};
export const milestones = {
  count: () => read<number | bigint>(judge, "get_milestone_count"),
  get: (id: bigint, state?: TransactionHashVariant) => read<Milestone>(judge, "get_milestone", [id], state),
  submission: (id: bigint, attempt: number, state?: TransactionHashVariant) => read<Submission>(judge, "get_submission", [id, attempt], state),
  verification: (id: bigint, attempt: number, state?: TransactionHashVariant) => read<Verification>(judge, "get_verification", [id, attempt], state),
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
