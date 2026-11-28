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
  const filters = ["Все этапы", "Созданные мной", "Назначенные мне", "Завершённые"];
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
      input.setCustomValidity("Выберите срок в будущем.");
      input.reportValidity();
      return;
    }
    void tx.run(judge, "create_milestone", [
      field(values, "title"), field(values, "task"), field(values, "deliverable"), field(values, "criteria"),
      field(values, "reference"), BigInt(deadline), Number(field(values, "attempts")), field(values, "executor"),
    ]);
  }
  return <>
    <p className="kicker">Milestone Judge</p><h1>Рабочая область</h1>
    <ExplorerLinks/>
    <details className="panel section"><summary>Создать этап</summary>
      <form onSubmit={create}>
        <label>Название<input name="title" required maxLength={120}/></label>
        <label>Описание задачи<textarea name="task" required minLength={20} maxLength={2000}/></label>
        <label>Ожидаемый результат<textarea name="deliverable" required minLength={10} maxLength={1000}/></label>
        <label>Критерии, по одному на строку<textarea name="criteria" required maxLength={3010}/></label>
        <div className="grid"><label>Срок в вашем часовом поясе<input name="deadline" required type="datetime-local" onInput={e => e.currentTarget.setCustomValidity("")}/></label>
          <label>Лимит попыток<input name="attempts" type="number" required min="1" max="5" defaultValue="3"/></label></div>
        <label>Адрес исполнителя<input name="executor" required pattern="0x[0-9a-fA-F]{40}"/></label>
        <label>Ссылка на описание (необязательно)<input name="reference" type="url" maxLength={500}/></label>
        {!tx.ready && <p className="muted">Для записи подключите кошелёк к Studio Next.</p>}
        <button className="primary" disabled={!tx.ready || tx.busy}>Создать этап в GenLayer</button>
      </form>
    </details>
    <Tracker transaction={tx}/>
    <section className="section">
      <div className="row">{filters.map((label, i) => <button aria-pressed={filter === i} key={label} onClick={() => setFilter(i)}>{label}</button>)}
        <button onClick={() => setRevision(n => n + 1)}>Обновить</button></div>
      <Feedback error={data.error} loading={!data.value}/>
      {entries && <><div className="grid section">{entries.map(item =>
        <article className="panel" key={String(item.id)}><div className="row"><span className="mono">#{String(item.id)}</span><Status status={item.status}/></div>
          <h2><Link href={"/milestone/" + item.id}>{item.project_name}</Link></h2><p>{item.expected_deliverable}</p>
        </article>)}</div>
        {entries.length === 0 && <p className="muted">На этой странице нет этапов по выбранному фильтру.</p>}
        <div className="row"><button disabled={!page} onClick={() => setPage(n => n - 1)}>Новее</button>
          <span>Страница {page + 1} · Всего этапов {String(data.value?.count)}</span>
          <button disabled={!data.value?.more} onClick={() => setPage(n => n + 1)}>Старее</button></div></>}
    </section>
  </>;
}

type Submission = { evidence_url:string; explanation:string; supplementary_url:string; evaluation_runs:number | bigint };
export function MilestoneRoom({id}: {id: string}) {
  const {account} = useWallet();
  const [revision, setRevision] = useState(0);
  const tx = useTransaction(() => setRevision(n => n + 1));
  const load = useCallback(async () => {
    const mid = BigInt(id);
    const [item, state] = await Promise.all([milestones.get(mid), read<{deadline_passed:boolean; attempts_left:number | bigint}>(judge,"get_status",[mid])]);
    const submission = Number(item.submission_count) ? await read<Submission>(judge,"get_submission",[mid,0]) : undefined;
    const verdict = Number(submission?.evaluation_runs) > 0 ? await read<Record<string,unknown>>(judge,"get_verification",[mid,0]) : undefined;
    return {item, state, submission, verdict};
  }, [id]);
  const data = useData(load, revision);
  const item = data.value?.item;
  if (!item) return <><Link href="/workspace">Все этапы</Link><h1>Этап #{id}</h1><Feedback error={data.error} loading/></>;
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
  return <><Link href="/workspace">Все этапы</Link><div className="row section"><span className="mono">#{id}</span><Status status={item.status}/>
      <button onClick={() => setRevision(n => n + 1)}>Обновить</button></div>
    <h1>{item.project_name}</h1><ExplorerLinks/><Feedback error={data.error}/>
    <div className="grid section"><section className="panel"><h2>Задача</h2><p>{item.task_description}</p><h3>Ожидаемый результат</h3><p>{item.expected_deliverable}</p>
      <h3>Критерии</h3><ol>{item.acceptance_criteria.map(criterion => <li key={criterion}>{criterion}</li>)}</ol>
    </section><section className="panel"><h2>Участники</h2>
      <p>Заказчик<br/><code>{item.creator}</code></p><p>Исполнитель<br/><code>{item.executor || "Открыто для исполнителей"}</code></p>
      <p>Срок<br/><code>{new Date(Number(item.deadline) * 1000).toISOString()}</code></p>
      <p>Попыток использовано {String(item.submission_count)} из {String(item.max_submissions)}</p>
    </section></div>
    <section className="panel section"><h2>Доказательства</h2>
      {submission ? <><p className="mono">{submission.evidence_url}</p><p>{submission.explanation}</p></> : <p className="muted">Доказательства ещё не поданы.</p>}
      {canSubmit && <form onSubmit={submit}>
        <label>Публичный URL<input name="url" required type="url" maxLength={500}/></label>
        <label>Пояснение<textarea name="notes" maxLength={1500}/></label>
        <label>Дополнительная ссылка<input name="extra" type="url" maxLength={500}/></label>
        <button disabled={!tx.ready || tx.busy} className="primary">{item.status === "OPEN" ? "Подать доказательства" : "Подать исправление"}</button>
      </form>}
      {canJudge && <button className="primary" disabled={!tx.ready || tx.busy} onClick={() => tx.run(judge,"evaluate_milestone",[BigInt(id)])}>Запустить проверку валидаторами</button>}
    </section><Tracker transaction={tx}/>
    <section className="panel section"><h2>Вердикт и отчёт</h2>
      {verdict ? <><p><Status status={String(verdict.decision ?? item.status)}/></p><p>{String(verdict.evidence_summary ?? "")}</p>
        <details><summary>Данные отчёта из GenLayer</summary><pre>{dump(verdict)}</pre></details></> : <p className="muted">Для текущей попытки отчёта пока нет.</p>}
    </section>
  </>;
}
