import Link from "next/link";
import { explorer, judge, ledger, rpc } from "@/lib/config";

export const metadata = {title:"Documentation"};

export default function Docs() {
  return <><p className="kicker">Architecture and verification</p><h1>Documentation</h1>
    <div className="grid"><section className="panel"><h2>Milestone Judge</h2>
      <p>Stores criteria, evidence links, and verification results. After evidence is submitted, the client or contractor requests a review in a separate transaction.</p>
      <a className="mono" href={explorer + "/address/" + judge}>{judge}</a>
    </section><section className="panel"><h2>ServiceCreditLedger</h2>
      <p>Stores downtime cases and assessments. It merges overlapping intervals and compares the total downtime with the allowance.</p>
      <a className="mono" href={explorer + "/address/" + ledger}>{ledger}</a>
    </section></div>
    <section className="panel section"><h2>Why GenLayer</h2>
      <p>Evaluating acceptance criteria against a live page requires external evidence. Solidity contracts need an oracle to obtain that evidence, and a single LLM call puts the decision in one service. GenLayer validators independently retrieve evidence and compare the fields that determine the outcome under the Equivalence Principle.</p>
      <p>Studio Devnet RPC (61997) <code>{rpc}</code></p>
      <a href="https://docs.genlayer.com/developers/intelligent-contracts/equivalence-principle">Read about the Equivalence Principle</a>
    </section>
    <section className="panel section"><h2>Audit a revision</h2>
      <p>Open a milestone in the <Link href="/workspace">workspace</Link> and select Open revision audit. Select a submission and optionally compare it with another attempt. The audit shows evidence links, verdicts, changes in criterion status, and the validators’ recorded explanations.</p>
      <p>The address bar keeps the attempt selection for sharing. Download the audit JSON to retain a copy with the chain ID, contract address, and read time. The existing contract exposes the latest report for each attempt.</p>
    </section>
    <section className="panel section"><h2>Quick test</h2><ol>
      <li>Open the <Link href="/treasury">SLA ledger</Link>, select a case, and view a saved assessment if one is available.</li>
      <li>Connect your wallet to Studio Next and use the Studio faucet to get test GEN. Use two addresses for the full workflow.</li>
      <li>Create a milestone in the <Link href="/workspace">workspace</Link>, set a future deadline, and assign the second address as the contractor. For example, require the documentation page to describe a workflow that evaluates submitted evidence.</li>
      <li>Use the contractor address to submit the <a href="https://docs.genlayer.com/developers/intelligent-contracts/when-to-use-genlayer">GenLayer documentation page</a> and explain where to find the evidence.</li>
      <li>Request a review, wait for finalization, and open the report. The outcome depends on the page content and validator votes.</li>
    </ol><p>Milestone verification and downtime assessment run independently. These contracts do not handle service credits, escrow, or payouts.</p></section>
  </>;
}
