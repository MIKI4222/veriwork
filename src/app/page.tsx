"use client";

import { useState } from "react";
import Link from "next/link";
import { cases, milestones } from "@/lib/genlayer";
import { Feedback, useData } from "@/components/data";

const steps = [
  ["Согласовать критерии", "Заказчик создаёт этап и публикует конкретные критерии приёмки в Milestone Judge."],
  ["Представить результат", "Исполнитель публикует ссылку на доступный результат и поясняет, где искать подтверждения."],
  ["Запустить проверку", "Валидаторы GenLayer независимо открывают источники и оценивают каждый критерий."],
  ["Получить вердикт", "При согласии валидаторов результат сохраняется в контракте вместе с отчётом по критериям."],
];
const load = () => Promise.all([milestones.count(), cases.count()]);

export default function Home() {
  const [selected, setSelected] = useState(0);
  const data = useData(load, 0);
  return <>
    <section className="hero"><p className="kicker">GenLayer Studio Next</p>
      <h1>Приёмка работы по проверяемым критериям</h1>
      <p>Заказчик и исполнитель видят, что проверили валидаторы, на какие доказательства они опирались и какой вердикт записан в GenLayer.</p>
      <div className="row"><Link className="button primary" href="/workspace">Открыть рабочую область</Link>
        <Link className="button" href="/treasury">Открыть SLA-реестр</Link></div>
    </section>
    <section aria-label="Данные сети" className="section">
      <Feedback error={data.error} loading={!data.value}/>
      {data.value && <div className="grid metrics">
        <div className="panel"><strong>{String(data.value[0])}</strong><span className="metric-label">Этапов в Milestone Judge</span></div>
        <div className="panel"><strong>{String(data.value[1])}</strong><span className="metric-label">Записей в SLA-реестре</span></div>
      </div>}
    </section>
    <section className="section"><h2>Как проходит проверка</h2>
      <div className="grid">{steps.map(([title], i) =>
        <button key={title} aria-pressed={i === selected} onClick={() => setSelected(i)}>{title}</button>)}</div>
      <p className="panel section">{steps[selected][1]}</p>
    </section>
  </>;
}