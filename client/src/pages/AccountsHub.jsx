import { useEffect, useState } from 'react';
import { api } from '../api';
import { printPage, showDate } from '../print';
import Accounts from './Accounts';

const TABS = ['Overview', 'Vouchers', 'Ledger', 'Chart of Accounts', 'Trial Balance', 'Income Statement', 'Balance Sheet'];
const ACCOUNTS = [
  ['Cash', 'Asset'], ['Bank', 'Asset'], ['Client receivable', 'Asset'], ['Advance from clients', 'Liability'],
  ['Package sales', 'Income'], ['Other income', 'Income'], ['Expenses', 'Expense'],
];
const num = (n) => Math.round(n).toLocaleString();
const day = (d) => d.toLocaleDateString('en-CA');

// Double entry: every line has a debit account and a credit account
function journal({ credits, debits }, clients) {
  const priced = new Set(clients.filter((c) => c.packagePrice > 0).map((c) => c._id));
  return [
    ...clients.filter((c) => priced.has(c._id)).map((c) => ({
      date: c.convertedAt, text: `Package booked: ${c.name}`, dr: 'Client receivable', cr: 'Package sales', amount: c.packagePrice, party: c._id,
    })),
    ...credits.map((r) => r.number
      ? { date: r.date, text: `${r.number} ${r.client?.name || ''}`, dr: r.method, cr: priced.has(r.client?._id) ? 'Client receivable' : 'Package sales', amount: r.amount, party: r.client?._id }
      : { date: r.date, text: r.title, dr: r.method, cr: 'Other income', amount: r.amount }),
    ...debits.map((e) => ({ date: e.date, text: e.title, dr: 'Expenses', cr: e.method, amount: e.amount })),
  ].map((e) => ({ ...e, date: e.date.slice(0, 10) })).sort((a, b) => a.date.localeCompare(b.date));
}

// Net balance of each account (debit is +). Clients who paid extra become a liability
function balances(lines) {
  const total = Object.fromEntries(ACCOUNTS.map(([name]) => [name, 0]));
  const party = {};
  for (const l of lines) {
    total[l.dr] += l.amount;
    total[l.cr] -= l.amount;
    if (l.dr === 'Client receivable') party[l.party] = (party[l.party] || 0) + l.amount;
    if (l.cr === 'Client receivable') party[l.party] = (party[l.party] || 0) - l.amount;
  }
  const advance = Object.values(party).reduce((s, v) => s + Math.max(-v, 0), 0);
  total['Client receivable'] += advance;
  total['Advance from clients'] = -advance;
  return total;
}

export default function AccountsHub() {
  const [tab, setTab] = useState('Overview');
  const [lines, setLines] = useState(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [account, setAccount] = useState('Cash');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api('/accounts'), api('/leads?clients=true')])
      .then(([a, c]) => setLines(journal(a, c.leads)))
      .catch((err) => setError(err.message));
  }, [tab]);

  function period(months, offset = 0) {
    const now = new Date();
    if (months === 0) { setFrom(''); setTo(''); return; }
    const start = months === 12 ? new Date(now.getFullYear(), 0, 1) : new Date(now.getFullYear(), now.getMonth() - offset, 1);
    setFrom(day(start));
    setTo(day(new Date(start.getFullYear(), start.getMonth() + months, 0)));
  }

  const tabs = (
    <div className="tools">
      {TABS.map((t) => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}
    </div>
  );

  if (tab === 'Vouchers') return <div>{tabs}<Accounts /></div>;
  if (!lines) return <div>{tabs}<p>{error || 'Loading...'}</p></div>;

  const inPeriod = lines.filter((l) => (!from || l.date >= from) && (!to || l.date <= to));
  const now = balances(lines.filter((l) => !to || l.date <= to));
  const moved = balances(inPeriod);
  const sales = -moved['Package sales'];
  const other = -moved['Other income'];
  const spent = moved.Expenses;
  const profitToDate = -now['Package sales'] - now['Other income'] - now.Expenses;
  const assets = now.Cash + now.Bank + now['Client receivable'];

  let head = [];
  let rows = [];
  if (tab === 'Overview') {
    head = ['Date', 'Detail', 'Debit account', 'Credit account', 'Amount'];
    rows = inPeriod.slice(-10).reverse().map((l) => [showDate(l.date), l.text, l.dr, l.cr, num(l.amount)]);
  } else if (tab === 'Ledger') {
    head = ['Date', 'Detail', 'Debit', 'Credit', 'Balance'];
    let run = lines.filter((l) => from && l.date < from).reduce((s, l) => s + (l.dr === account ? l.amount : 0) - (l.cr === account ? l.amount : 0), 0);
    rows = [['', 'Opening balance', '', '', num(run)]];
    for (const l of inPeriod.filter((x) => x.dr === account || x.cr === account)) {
      run += l.dr === account ? l.amount : -l.amount;
      rows.push([showDate(l.date), l.text, l.dr === account ? num(l.amount) : '', l.cr === account ? num(l.amount) : '', num(run)]);
    }
  } else if (tab === 'Chart of Accounts') {
    head = ['Account', 'Type', 'Balance'];
    rows = ACCOUNTS.map(([name, type]) => [name, type, num(Math.abs(now[name]))]);
  } else if (tab === 'Trial Balance') {
    head = ['Account', 'Debit', 'Credit'];
    rows = ACCOUNTS.map(([name]) => [name, now[name] > 0 ? num(now[name]) : '', now[name] < 0 ? num(-now[name]) : '']);
    const sum = (sign) => Object.values(now).reduce((s, v) => s + Math.max(v * sign, 0), 0);
    rows.push(['Total', num(sum(1)), num(sum(-1))]);
  } else if (tab === 'Income Statement') {
    head = ['Item', 'Amount (PKR)'];
    rows = [['Package sales', num(sales)], ['Other income', num(other)], ['Total income', num(sales + other)], ['Expenses', num(spent)], ['Net profit', num(sales + other - spent)]];
  } else {
    head = ['Item', 'Amount (PKR)'];
    rows = [['Cash', num(now.Cash)], ['Bank', num(now.Bank)], ['Client receivable', num(now['Client receivable'])], ['Total assets', num(assets)],
      ['Advance from clients (liability)', num(-now['Advance from clients'])], ['Profit to date (equity)', num(profitToDate)],
      ['Total liabilities and equity', num(profitToDate - now['Advance from clients'])]];
  }

  return (
    <div>
      <div className="page-head">
        <div><h1>Accounts</h1><p className="sub">Ledgers and financial reports</p></div>
        <button onClick={() => printPage(tab === 'Ledger' ? `Ledger: ${account}` : tab, head, rows, `Period: ${from || 'start'} to ${to || 'today'}`)}>Print</button>
      </div>
      {tabs}
      <div className="filters">
        <div className="tools">
          <input type="date" title="From" value={from} onChange={(e) => setFrom(e.target.value)} />
          <input type="date" title="To" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <div className="tools">
          <button onClick={() => period(1)}>This month</button>
          <button onClick={() => period(1, 1)}>Last month</button>
          <button onClick={() => period(12)}>This year</button>
          <button onClick={() => period(0)}>All time</button>
          {tab === 'Ledger' && (
            <select value={account} onChange={(e) => setAccount(e.target.value)}>
              {ACCOUNTS.filter(([n]) => n !== 'Advance from clients').map(([n]) => <option key={n}>{n}</option>)}
            </select>
          )}
        </div>
      </div>

      {tab === 'Overview' && (
        <div className="summary">
          {[['Cash & bank', now.Cash + now.Bank], ['Receivable', now['Client receivable']], ['Income', sales + other], ['Expenses', spent], ['Net profit', sales + other - spent]].map(([label, value]) => (
            <div className="card stat" key={label}><div className="stat-top">{label}</div><strong>{num(value)}</strong></div>
          ))}
        </div>
      )}

      <table>
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}