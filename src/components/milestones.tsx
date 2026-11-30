"use client";

import Link from "next/link";
import { useCallback, useState, type FormEvent } from "react";
import { explorer, judge, ledger } from "@/lib/config";
import { dump, milestones, read, sameAddress } from "@/lib/genlayer";
import { Feedback, Tracker, field, useData, useTransaction } from "./data";
import { useWallet } from "./wallet";

const terminal = ["APPROVED", "REJECTED", "EXHAUSTED"];
function Status({status}: {status: string}) {
  return <span className={"badge " + (status === "APPROVED" ? "good" : terminal.includes(status) ? "" : "pending")}>{status}</span>;
}
function ExplorerLinks() {
  return <div className="row"><a href={explorer + "/address/" + judge}>Milestone Judge</a>
    <a href={explorer + "/address/" + ledger}>ServiceCreditLedger</a></div>;
}

export function Workspace() {
  const {account} = useWallet();
  const [revision, setRevision] = useState(0);
  const [page, setPage] = useState(0);
  const [filter, setFilter] = useState(0);
  const filters = ["All milestones", "Created by me", "Assigned to me", "Completed"];
  const tx = useTransaction(() => setRevision(n => n + 1));
  const load = useCallback(async () => {
    const count = BigInt(await milestones.count());
    const end = count - BigInt(page * 12);
    const size = end >= 12n ? 12 : end > 0n ? Number(end) : 0;
    const entries = await Promise.all(Array.from({length:size}, (_, i) => milestones.get(end - BigInt(i))));
    return {entries, more: end > 12n, count};
  }, [page]);
  const data = useData(load, revision);
  const entries = data.value?.entries.filter(item => [
    true, sameAddress(account, item.creator), sameAddress(account, item.executor), terminal.includes(item.status),
  ][filter]);
  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const deadline = Math.floor(new Date(field(values, "deadline")).getTime() / 1000);
    if (!Number.isSafeInteger(deadline) || deadline <= Date.now() / 1000) {
      const input = event.currentTarget.elements.namedItem("deadline") as HTMLInputElement;
      input.setCustomValidity("Choose a deadline in the future.");
      input.reportValidity();
      return;
    }
    void tx.run(judge, "create_milestone", [
      field(values, "title"), field(values, "task"), field(values, "deliverable"), field(values, "criteria"),
      field(values, "reference"), BigInt(deadline), Number(field(values, "attempts")), field(values, "executor"),
    ]);
  }
  return <>
    <p className="kicker">Milestone Judge</p><h1>Workspace</h1>
    <ExplorerLinks/>
    <details className="panel section"><summary>Create milestone</summary>
      <form onSubmit={create}>
        <label>Title<input name="title" required maxLength={120}/></label>
        <label>Task description<textarea name="task" required minLength={20} maxLength={2000}/></label>
        <label>Expected deliverable<textarea name="deliverable" required minLength={10} maxLength={1000}/></label>
        <label>Acceptance criteria, one per line<textarea name="criteria" required maxLength={3010}/></label>
        <div className="grid"><label>Deadline in your local time<input name="deadline" required type="datetime-local" onInput={e => e.currentTarget.setCustomValidity("")}/></label>
          <label>Maximum submissions<input name="attempts" type="number" required min="1" max="5" defaultValue="3"/></label></div>
        <label>Contractor address<input name="executor" required pattern="0x[0-9a-fA-F]{40}"/></label>
        <label>Reference URL (optional)<input name="reference" type="url" maxLength={500}/></label>
        {!tx.ready && <p className="muted">Connect your wallet to Studio Next to submit transactions.</p>}
        <button className="primary" disabled={!tx.ready || tx.busy}>Create milestone on GenLayer</button>
      </form>
    </details>
    <Tracker transaction={tx}/>
    <section className="section">
      <div className="row">{filters.map((label, i) => <button aria-pressed={filter === i} key={label} onClick={() => setFilter(i)}>{label}</button>)}
        <button onClick={() => setRevision(n => n + 1)}>Refresh</button></div>
      <Feedback error={data.error} loading={!data.value}/>
      {entries && <><div className="grid section">{entries.map(item =>
        <article className="panel" key={String(item.id)}><div className="row"><span className="mono">#{String(item.id)}</span><Status status={item.status}/></div>
          <h2><Link href={"/milestone/" + item.id}>{item.project_name}</Link></h2><p>{item.expected_deliverable}</p>
          {Number(item.submission_count) > 0 && <Link href={`/milestone/${item.id}/review`}>Revision audit</Link>}
        </article>)}</div>
        {entries.length === 0 && <p className="muted">No milestones on this page match the selected filter.</p>}
        <div className="row"><button disabled={!page} onClick={() => setPage(n => n - 1)}>Newer</button>
          <span>Page {page + 1} · Total milestones {String(data.value?.count)}</span>
          <button disabled={!data.value?.more} onClick={() => setPage(n => n + 1)}>Older</button></div></>}
    </section>
  </>;
}

export function MilestoneRoom({id}: {id: string}) {
  const {account} = useWallet();
  const [revision, setRevision] = useState(0);
  const tx = useTransaction(() => setRevision(n => n + 1));
  const load = useCallback(async () => {
    const mid = BigInt(id);
    const [item, state] = await Promise.all([milestones.get(mid), read<{deadline_passed:boolean; attempts_left:number | bigint}>(judge,"get_status",[mid])]);
    const attempt = Number(item.submission_count);
    const submission = attempt ? await milestones.submission(mid, attempt) : undefined;
    const verdict = Number(submission?.evaluation_runs) > 0 ? await milestones.verification(mid, attempt) : undefined;
    return {item, state, submission, verdict};
  }, [id]);
  const data = useData(load, revision);
  const item = data.value?.item;
  if (!item) return <><Link href="/workspace">All milestones</Link><h1>Milestone #{id}</h1><Feedback error={data.error} loading/></>;
  const {state, submission, verdict} = data.value!;
  const assigned = sameAddress(account, item.executor);
  const creator = sameAddress(account, item.creator);
  const revisionAllowed = ["REVISION_REQUIRED","INCONCLUSIVE"].includes(item.status) && Number(state.attempts_left) > 0;
  const canSubmit = Boolean(account && !creator && !state.deadline_passed &&
    ((item.status === "OPEN" && (!item.executor || assigned)) || (assigned && revisionAllowed)));
  const canJudge = (assigned || creator) && (item.status === "SUBMITTED" ||
    (item.status === "INCONCLUSIVE" && Number(submission?.evaluation_runs) < 3));
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    void tx.run(judge, item?.status === "OPEN" ? "submit_evidence" : "submit_revision",
      [BigInt(id), field(values,"url"),field(values,"notes"),field(values,"extra")]);
  }
  return <><Link href="/workspace">All milestones</Link><div className="row section"><span className="mono">#{id}</span><Status status={item.status}/>
      <button onClick={() => setRevision(n => n + 1)}>Refresh</button></div>
    <h1>{item.project_name}</h1><ExplorerLinks/><Feedback error={data.error}/>
    <div className="row section"><Link href={`/milestone/${id}/review`} className="button">Open revision audit</Link></div>
    <div className="grid section"><section className="panel"><h2>Task</h2><p>{item.task_description}</p><h3>Expected deliverable</h3><p>{item.expected_deliverable}</p>
      <h3>Acceptance criteria</h3><ol>{item.acceptance_criteria.map(criterion => <li key={criterion}>{criterion}</li>)}</ol>
    </section><section className="panel"><h2>Participants</h2>
      <p>Client<br/><code>{item.creator}</code></p><p>Contractor<br/><code>{item.executor || "Open to contractors"}</code></p>
      <p>Deadline<br/><code>{new Date(Number(item.deadline) * 1000).toISOString()}</code></p>
      <p>Submissions used {String(item.submission_count)} of {String(item.max_submissions)}</p>
    </section></div>
    <section className="panel section"><h2>Evidence</h2>
      {submission ? <><p className="mono">{submission.evidence_url}</p><p>{submission.explanation}</p></> : <p className="muted">No evidence has been submitted yet.</p>}
      {canSubmit && <form onSubmit={submit}>
        <label>Public URL<input name="url" required type="url" maxLength={500}/></label>
        <label>Notes<textarea name="notes" maxLength={1500}/></label>
        <label>Supplementary URL<input name="extra" type="url" maxLength={500}/></label>
        <button disabled={!tx.ready || tx.busy} className="primary">{item.status === "OPEN" ? "Submit evidence" : "Submit revision"}</button>
      </form>}
      {canJudge && <button className="primary" disabled={!tx.ready || tx.busy} onClick={() => tx.run(judge,"evaluate_milestone",[BigInt(id)])}>Request validator review</button>}
    </section><Tracker transaction={tx}/>
    <section className="panel section"><h2>Verdict and report</h2>
      {verdict ? <><p><Status status={String(verdict.decision ?? item.status)}/></p><p>{String(verdict.evidence_summary ?? "")}</p>
        <details><summary>On-chain verification report</summary><pre>{dump(verdict)}</pre></details></> : <p className="muted">No report is available for the current submission.</p>}
    </section>
  </>;
}
