import Link from "next/link";
import { explorer, judge, ledger, rpc } from "@/lib/config";

export const metadata = {title:"Документация"};

export default function Docs() {
  return <><p className="kicker">Архитектура и проверка</p><h1>Документация</h1>
    <div className="grid"><section className="panel"><h2>Milestone Judge</h2>
      <p>Хранит критерии, ссылки на доказательства и результаты каждой проверки. После подачи исполнитель или заказчик запускает оценку отдельной транзакцией.</p>
      <a className="mono" href={explorer + "/address/" + judge}>{judge}</a>
    </section><section className="panel"><h2>ServiceCreditLedger</h2>
      <p>Хранит случаи простоя и историю оценок. Пересекающиеся интервалы объединяются, а общий простой сравнивается с лимитом.</p>
      <a className="mono" href={explorer + "/address/" + ledger}>{ledger}</a>
    </section></div>
    <section className="panel section"><h2>Зачем здесь GenLayer</h2>
      <p>Оценка критерия по живой веб-странице зависит от внешних данных. Solidity сама не загружает веб-страницы. Один вызов LLM передаёт решение одному сервису. GenLayer позволяет валидаторам независимо получить доказательства и сверить значимые поля оценки по принципу эквивалентности.</p>
      <p>RPC сети Studio Devnet (61997) <code>{rpc}</code></p>
      <a href="https://docs.genlayer.com/developers/intelligent-contracts/equivalence-principle">Принцип эквивалентности в документации GenLayer</a>
    </section>
    <section className="panel section"><h2>Быстрая проверка</h2><ol>
      <li>Откройте <Link href="/treasury">реестр простоев</Link>, выберите существующий случай и откройте одну из сохранённых оценок, если она доступна.</li>
      <li>Подключите кошелёк к Studio Next и пополните его тестовыми GEN через Studio. Для полного сценария используйте два разных адреса.</li>
      <li>В <Link href="/workspace">рабочей области</Link> создайте этап со сроком в будущем и назначьте второй адрес исполнителем. Пример критерия — «На странице документации явно указано, что GenLayer позволяет проверять внешние веб-данные».</li>
      <li>Со второго адреса подайте публичную ссылку на <a href="https://docs.genlayer.com/developers/intelligent-contracts/when-to-use-genlayer">страницу GenLayer</a> и поясните, где находится доказательство.</li>
      <li>Запустите оценку, дождитесь финализации и откройте отчёт. Исход зависит от содержания страницы и голосов валидаторов.</li>
    </ol><p>В используемых контрактах отсутствуют сервисные кредиты и эскроу. Верификация результата и оценка простоя доступны как отдельные сценарии.</p></section>
  </>;
}