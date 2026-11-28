"use client";

import { useCallback, useState, type FormEvent } from "react";
import { Feedback, Tracker, field, useData, useTransaction } from "@/components/data";
import { useWallet } from "@/components/wallet";
import { explorer, ledger } from "@/lib/config";
import { cases, dump, sameAddress } from "@/lib/genlayer";

export default function Treasury() {
  const {account} = useWallet();
  const [revision, setRevision] = useState(0);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState("");
  const [assessment, setAssessment] = useState(0);
  const tx = useTransaction(() => setRevision(n => n + 1));
  const load = useCallback(async () => {
    const count = Number(await cases.count());
    const end = Math.max(0, count - page * 10);
    const ids = await Promise.all(Array.from({length: Math.min(end, 10)}, (_, i) => cases.id(end - 1 - i)));
    return {count, ids, more:end > 10};
  }, [page]);
  const loadCase = useCallback(() => selected ? cases.get(selected) : Promise.resolve(undefined), [selected]);
  const data = useData(load, revision);
  const detail = useData(loadCase, revision);
  const entry = detail.value?.id === selected ? detail.value : undefined;
  const count = Number(entry?.assessment_count ?? 0);
  const number = assessment || count;
  const loadAssessment = useCallback(async () =>
    selected && number > 0 ? {key:selected + ":" + number, record:await cases.assessment(selected,number)} : undefined,
  [selected, number]);
  const report = useData(loadAssessment, revision);
  function choose(id: string) {
    setSelected(id);
    setAssessment(0);
  }
  function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const urls = field(values,"urls").split(/\r?\n/).map(url => url.trim()).filter(Boolean);
    void tx.run(ledger,"register_case",[
      field(values,"id"),field(values,"service"),field(values,"start"),field(values,"end"),
      Number(field(values,"allowance")), JSON.stringify(urls),
    ]);
  }
  return <><p className="kicker">ServiceCreditLedger</p><h1>SLA incident ledger</h1>
    <p>Assess downtime covered by selected public incident reports and compare it with a stated allowance.</p>
    <a className="mono" href={explorer + "/address/" + ledger}>{ledger}</a>
    <details className="panel section"><summary>Register an incident case</summary>
      <form onSubmit={register}>
        <div className="grid"><label>Case ID<input name="id" required pattern="[a-z0-9][a-z0-9_\u005c-]{2,47}" placeholder="api-outage-01"/></label>
        <label>Service<input name="service" required minLength={3} maxLength={120}/></label></div>
        <div className="grid"><label>Period start (UTC)<input name="start" required placeholder="2026-11-01T00:00:00Z"/></label>
        <label>Period end (UTC)<input name="end" required placeholder="2026-11-02T00:00:00Z"/></label></div>
        <label>Downtime allowance in seconds<input name="allowance" type="number" min="0" max="2678400" required/></label>
        <label>One to five HTTPS report URLs, one per line<textarea name="urls" required maxLength={2004}/></label>
        {!tx.ready && <p className="muted">Connect your wallet to Studio Next to submit transactions.</p>}
        <button className="primary" disabled={!tx.ready || tx.busy}>Register on GenLayer</button>
      </form>
    </details>
    <Tracker transaction={tx}/>
    <section className="section"><div className="row"><h2>Incident cases</h2><button onClick={() => setRevision(n => n + 1)}>Refresh</button></div>
      <Feedback error={data.error} loading={!data.value}/>
      {data.value && <><p>On-chain cases {data.value.count}</p>
        <div className="row">{data.value.ids.map(id => <button key={id} aria-pressed={selected === id} onClick={() => choose(id)}>{id}</button>)}</div>
        <div className="row section"><button disabled={!page} onClick={() => setPage(n => n - 1)}>Newer</button>
        <button disabled={!data.value.more} onClick={() => setPage(n => n + 1)}>Older</button></div></>}
    </section>
    {selected && <section className="panel section"><h2>{selected}</h2>
      <Feedback error={detail.error} loading={!entry}/>
      {entry && <><p>{entry.service} · allowance {entry.allowed_downtime_seconds} s</p>
        <p className="mono">{entry.period_start} — {entry.period_end}</p>
        <p>Owner <code>{entry.owner}</code></p>
        <ul>{entry.incident_urls.map(url => <li className="mono" key={url}>{url}</li>)}</ul>
        {sameAddress(account, entry.owner) && count < 20 &&
          <button className="primary" disabled={!tx.ready || tx.busy} onClick={() => tx.run(ledger,"assess_case",[selected])}>Run assessment</button>}
        {count > 0 && <div className="section"><label>Assessment history
          <select value={number} onChange={e => setAssessment(Number(e.target.value))}>
            {Array.from({length:count}, (_, i) => <option key={i + 1} value={i + 1}>Assessment {i + 1}</option>)}</select>
          </label>
          <Feedback error={report.error} loading={report.value?.key !== selected + ":" + number}/>
          {report.value?.key === selected + ":" + number && <pre>{dump(report.value.record)}</pre>}
        </div>}
      </>}
    </section>}
  </>;
}