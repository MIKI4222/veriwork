"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { chainId, explorer, judge } from "@/lib/config";
import { dump, type CriterionResult } from "@/lib/genlayer";
import { compareCriteria, evidenceLink, readReview, resolveAttempt, type ReviewAttempt } from "@/lib/review";
import { Feedback, useData } from "./data";

function Assessment({result}: {result?: CriterionResult}) {
  if (!result) return <p className="muted">Awaiting a recorded result</p>;
  const tone = result.status === "PASS" ? "good" : result.status === "FAIL" ? "error" : "pending";
  return <><span className={`badge ${tone}`}>{result.status}</span><p>{result.explanation}</p></>;
}

function Evidence({label, url}: {label: string; url: string}) {
  const href = evidenceLink(url);
  return <p><strong>{label}</strong><br/>{href
    ? <a className="mono" href={href} target="_blank" rel="noreferrer">{url}</a>
    : <span className="mono">{url}</span>}</p>;
}

function AttemptDetails({attempt}: {attempt: ReviewAttempt}) {
  const {submission, verification} = attempt;
  return <section className="panel">
    <h2>Attempt {String(submission.attempt)}</h2>
    <p><span className="badge">{verification?.decision ?? "Awaiting review"}</span></p>
    <Evidence label="Primary evidence" url={submission.evidence_url}/>
    {submission.supplementary_url && <Evidence label="Supplementary evidence" url={submission.supplementary_url}/>}
    {submission.explanation && <p><strong>Contractor notes</strong><br/>{submission.explanation}</p>}
    <p><strong>Submitted by</strong> <code>{submission.submitter}</code><br/>
      <time dateTime={submission.submitted_at}>{submission.submitted_at}</time></p>
    {verification && <>
      <p><strong>Validator findings</strong><br/>{verification.evidence_summary}</p>
      {verification.missing_items.length > 0 && <><h3>Missing evidence</h3>
        <ul>{verification.missing_items.map((text, index) => <li key={index}>{text}</li>)}</ul></>}
      {verification.unverified_claims.length > 0 && <><h3>Unverified claims</h3>
        <ul>{verification.unverified_claims.map((text, index) => <li key={index}>{text}</li>)}</ul></>}
      <p className="muted">Run {String(verification.run)} · <time dateTime={verification.verified_at}>{verification.verified_at}</time></p>
      <p>Reviewer <code>{verification.evaluator}</code></p>
    </>}
  </section>;
}

export function ReviewHistory({id, selected, comparison}: {id: string; selected?: string; comparison?: string}) {
  const router = useRouter();
  const [revision, setRevision] = useState(0);
  const load = useCallback(() => readReview(BigInt(id)), [id]);
  const {value, error} = useData(load, revision);
  const room = "/milestone/" + id;
  const history = room + "/review";
  const count = value?.attempts.length ?? 0;
  const currentNumber = resolveAttempt(selected, count) ?? count;
  const compareNumber = resolveAttempt(comparison, count);
  const baselineNumber = compareNumber !== currentNumber ? compareNumber : undefined;
  const current = value?.attempts[currentNumber - 1];
  const baseline = baselineNumber ? value?.attempts[baselineNumber - 1] : undefined;
  const rows = value && current ? compareCriteria(value.milestone.acceptance_criteria, current, baseline) : [];
  const changed = rows.filter(row => row.changed).length;

  function choose(attempt: number, compare?: number) {
    const query = new URLSearchParams({attempt: String(attempt)});
    if (compare && compare !== attempt) query.set("compare", String(compare));
    router.replace(history + "?" + query, {scroll: false});
  }

  function download() {
    if (!value || !current || error) return;
    const report = {
      schema: "veriwork.review.v1",
      source: {chainId, contract: judge, explorer: explorer + "/address/" + judge, state: "latest-final", readAt: value.readAt},
      milestone: value.milestone,
      attempt: current,
      comparison: baseline ?? null,
      criteria: rows,
    };
    const url = URL.createObjectURL(new Blob([dump(report) + "\n"], {type: "application/json"}));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `veriwork-${id}-attempt-${currentNumber}${baselineNumber ? "-vs-" + baselineNumber : ""}.json`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <>
    <Link href={room}>Back to milestone #{id}</Link>
    <p className="kicker section">Milestone Judge · #{id}</p>
    <h1>Revision audit</h1>
    {value && <p className="review-project">{value.milestone.project_name}</p>}
    <p className="muted">Inspect each evidence submission and its latest validator report from finalized GenLayer state.</p>
    <div className="row">
      <button onClick={() => setRevision(n => n + 1)}>Refresh from GenLayer</button>
      <a href={explorer + "/address/" + judge}>Milestone Judge in Explorer</a>
      {value && <span className="muted">Last read <time dateTime={value.readAt}>{value.readAt}</time></span>}
    </div>
    <Feedback error={error} loading={!value}/>
    {value && count === 0 && <section className="panel section"><h2>No submissions yet</h2>
      <p>Evidence and reports appear here after a contractor submits the first attempt.</p>
      <Link href={room}>Open the milestone workspace</Link>
    </section>}
    {current && <>
      <section className="panel section">
        <h2>Submission history</h2>
        <ol className="review-attempts">{value?.attempts.map(({submission, verification}) => {
          const attempt = Number(submission.attempt);
          return <li key={attempt}>
            <button type="button" aria-pressed={attempt === currentNumber} onClick={() => choose(attempt, baselineNumber)}>
              <strong>Attempt {attempt}</strong><span>{verification?.decision ?? "Awaiting review"}</span>
            </button>
          </li>;
        })}</ol>
        {count > 1 && <label className="review-compare">Compare with
          <select value={baselineNumber ?? ""} onChange={event => choose(currentNumber, Number(event.target.value) || undefined)}>
            <option value="">No comparison</option>
            {value?.attempts.filter(item => Number(item.submission.attempt) !== currentNumber).map(({submission}) =>
              <option key={String(submission.attempt)} value={String(submission.attempt)}>Attempt {String(submission.attempt)}</option>)}
          </select>
        </label>}
      </section>
      <div className="grid section">
        {baseline && <AttemptDetails attempt={baseline}/>}
        <AttemptDetails attempt={current}/>
      </div>
      <section className="panel section">
        <div className="row review-heading">
          <h2>Acceptance criteria</h2>
          <button onClick={download} disabled={Boolean(error)}>Download audit JSON</button>
        </div>
        {baseline && <p className="muted">{baseline.verification && current.verification
          ? `${changed} of ${rows.length} criterion statuses changed.`
          : "Both attempts need a recorded report to calculate status changes."}</p>}
        <ol className="review-criteria">{rows.map(({criterion, result, previous, changed}) =>
          <li key={criterion}><h3>{criterion}</h3>{changed && <span className="badge pending">Status changed</span>}
            <div className="grid">
              {baseline && <div><strong>Attempt {baselineNumber}</strong><br/><Assessment result={previous}/></div>}
              <div><strong>Attempt {currentNumber}</strong><br/><Assessment result={result}/></div>
            </div>
          </li>)}</ol>
      </section>
    </>}
  </>;
}
