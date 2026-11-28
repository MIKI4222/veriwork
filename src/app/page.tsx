"use client";

import { useState } from "react";
import Link from "next/link";
import { cases, milestones } from "@/lib/genlayer";
import { Feedback, useData } from "@/components/data";

const steps = [
  ["Agree on criteria", "The client creates a milestone and records specific acceptance criteria in Milestone Judge."],
  ["Submit the deliverable", "The contractor submits a public link and explains where to find the evidence."],
  ["Request a review", "GenLayer validators independently retrieve the sources and assess each criterion."],
  ["Receive a verdict", "When validators agree, the contract stores the verdict and the findings for each criterion."],
];
const load = () => Promise.all([milestones.count(), cases.count()]);

export default function Home() {
  const [selected, setSelected] = useState(0);
  const data = useData(load, 0);
  return <>
    <section className="hero"><p className="kicker">GenLayer Studio Next</p>
      <h1>Verify work against clear acceptance criteria</h1>
      <p>Clients and contractors can see which criteria validators checked, what evidence they reviewed, and which verdict GenLayer recorded.</p>
      <div className="row"><Link className="button primary" href="/workspace">Open workspace</Link>
        <Link className="button" href="/treasury">Open SLA ledger</Link></div>
    </section>
    <section aria-label="On-chain data" className="section">
      <Feedback error={data.error} loading={!data.value}/>
      {data.value && <div className="grid metrics">
        <div className="panel"><strong>{String(data.value[0])}</strong><span className="metric-label">Milestone Judge milestones</span></div>
        <div className="panel"><strong>{String(data.value[1])}</strong><span className="metric-label">SLA ledger cases</span></div>
      </div>}
    </section>
    <section className="section"><h2>How verification works</h2>
      <div className="grid">{steps.map(([title], i) =>
        <button key={title} aria-pressed={i === selected} onClick={() => setSelected(i)}>{title}</button>)}</div>
      <p className="panel section">{steps[selected][1]}</p>
    </section>
  </>;
}