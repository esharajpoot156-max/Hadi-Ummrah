import { Pencil, Printer, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api';
import ExcelTools from '../ExcelTools';
import { printPage, showDate } from '../print';

const emptyForm = { type: 'debit', title: '', amount: '', method: 'Cash', date: '', note: '' };
const money = (n) => 'PKR ' + n.toLocaleString();
const label = (e) => (e.number ? `${e.number} - ${e.client?.name || ''}` : e.title);

export default function Accounts() {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [tab, setTab] = useState('All');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [error, setError] = useState('');

  const load = async () => setData(await api('/accounts'));

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  function stopEdit() {
    setEditing(null);
    setForm(emptyForm);
  }

  function startEdit(e) {
    setEditing(e);
    setForm({ type: e.kind, title: e.title || '', amount: e.amount, method: e.method, date: e.date.slice(0, 10), note: e.note || '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Receipt entries are saved in receipts, the rest in expenses
  const urlOf = (e) => (e.number ? `/receipts/${e._id}` : `/accounts/expenses/${e._id}`);

  async function run(action) {
    setError('');
    try {
      await action();
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  function save(e) {
    e.preventDefault();
    run(async () => {
      if (editing) await api(urlOf(editing), 'PATCH', form);
      else await api('/accounts/expenses', 'POST', form);
      stopEdit();
    });
  }

  function remove(entry) {
    if (!window.confirm('Delete this entry?')) return;
    run(async () => {
      await api(entry.number ? urlOf(entry) : `${urlOf(entry)}/cancel`, entry.number ? 'DELETE' : 'PATCH');
      if (editing?._id === entry._id) stopEdit();
    });
  }

  if (!data) return <p>{error || 'Loading...'}</p>;

  const entries = [
    ...data.credits.map((e) => ({ ...e, kind: 'credit' })),
    ...data.debits.map((e) => ({ ...e, kind: 'debit' })),
  ]
    .filter((e) => tab === 'All' || e.kind === tab.toLowerCase())
    .filter((e) => (!from || e.date.slice(0, 10) >= from) && (!to || e.date.slice(0, 10) <= to))
    .sort((a, b) => b.date.localeCompare(a.date));

  const sum = (kind) => entries.filter((e) => e.kind === kind).reduce((s, e) => s + e.amount, 0);

  const print = (list, title, footer) =>
    printPage(title, ['Date', 'Detail', 'Type', 'Method', 'Amount'],
      list.map((e) => [showDate(e.date), label(e), e.kind, e.method, money(e.amount)]), footer);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Accounts</h1>
          <p className="sub">Money in and money out</p>
        </div>
        <div className="tools">
      <ExcelTools name="accounts" columns={['Type', 'Title', 'Amount', 'Method', 'Date', 'Note']}
        rows={entries.map((e) => ({ Type: e.kind, Title: label(e), Amount: e.amount, Method: e.method, Date: e.date.slice(0, 10), Note: e.note }))}
        onRow={(r) => api('/accounts/expenses', 'POST', { type: String(r.Type).toLowerCase(), title: r.Title, amount: Number(String(r.Amount).replace(/,/g, '')), method: r.Method || 'Cash', date: r.Date, note: r.Note })}
        onDone={() => load()} />
        </div>
      </div>

      <div className="summary">
        <div className="card stat hot"><div className="stat-top">Current Balance</div><strong>{money(data.balance)}</strong></div>
        <div className="card stat"><div className="stat-top">Total Credit</div><strong>{money(data.totalCredit)}</strong></div>
        <div className="card stat"><div className="stat-top">Total Debit</div><strong>{money(data.totalDebit)}</strong></div>
      </div>

      <details className="panel" open={editing ? true : undefined}>
        <summary>+ Add entry</summary>
      <form onSubmit={save}>
        <select name="type" value={form.type} onChange={change} disabled={!!editing}>
          <option value="debit">Debit (Money out)</option>
          <option value="credit">Credit (Money in)</option>
        </select>
        {!editing?.number && <input name="title" placeholder="Title" value={form.title} onChange={change} required />}
        <input type="number" name="amount" min="1" placeholder="Amount (PKR)" value={form.amount} onChange={change} required />
        <select name="method" value={form.method} onChange={change}>
          <option>Cash</option>
          <option>Bank</option>
        </select>
        <label>Date <input type="date" name="date" value={form.date} onChange={change} /></label>
        <input name="note" placeholder="Note" value={form.note} onChange={change} />
        <button type="submit">{editing ? 'Update entry' : 'Add entry'}</button>
        {editing && <button type="button" onClick={stopEdit}>Cancel edit</button>}
      </form>
      </details>

      {error && <p>{error}</p>}

      <div className="page-head">
        <div className="tools">
          {['All', 'Credit', 'Debit'].map((t) => (
            <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>
          ))}
        </div>
        <div className="tools">
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} title="From" />
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} title="To" />
          <button onClick={() => print(entries, `${tab} entries`, `Credit: ${money(sum('credit'))} | Debit: ${money(sum('debit'))}`)}>
            Print all
          </button>
        </div>
      </div>

      <table>
        <thead><tr><th>Date</th><th>Detail</th><th>Type</th><th>Method</th><th>Amount</th><th>Actions</th></tr></thead>
        <tbody>
          {entries.map((e) => (
            <tr key={e._id}>
              <td>{showDate(e.date)}</td>
              <td>{label(e)}</td>
              <td><span className={`badge ${e.kind}`}>{e.kind}</span></td>
              <td>{e.method}</td>
              <td>{money(e.amount)}</td>
              <td>
                <button onClick={() => startEdit(e)} className="icon Pencil" title="Edit"><Pencil size={15} /></button>
                <button onClick={() => remove(e)} className="icon Trash2" title="Delete"><Trash2 size={15} /></button>
                <button onClick={() => print([e], 'Account voucher')} className="icon Printer" title="Print"><Printer size={15} /></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}