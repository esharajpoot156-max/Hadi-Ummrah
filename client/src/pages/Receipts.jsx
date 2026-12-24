import { Ban, MessageCircle, Pencil, Printer, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import TripFields, { emptyTrip, toTrip, tripRows, tripFooter, tripTotal } from '../TripFields';
import ExcelTools, { findByPhone } from '../ExcelTools';
import { printPage, showDate } from '../print';

const emptyForm = { client: '', amount: '', method: 'Cash', date: '', note: '', trip: emptyTrip };

export default function Receipts() {
  const [receipts, setReceipts] = useState([]);
  const [clients, setClients] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  async function load() {
    const r = await api('/receipts');
    const c = await api('/leads?clients=true');
    setReceipts(r.receipts);
    setClients(c.leads);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function save(e) {
    e.preventDefault();
    setError('');
    try {
      if (editing) await api(`/receipts/${editing}`, 'PATCH', form);
      else await api('/receipts', 'POST', form);
      setEditing(null);
      setForm(emptyForm);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  function startEdit(r) {
    setEditing(r._id);
    setForm({ client: r.client?._id || '', amount: r.amount, method: r.method, date: r.date.slice(0, 10), note: r.note || '', trip: toTrip(r.trip) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function remove(id) {
    if (!window.confirm('Delete this receipt?')) return;
    try {
      await api(`/receipts/${id}`, 'DELETE');
      if (editing === id) {
        setEditing(null);
        setForm(emptyForm);
      }
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const print = (list, title) =>
    printPage(title, ['No', 'Date', 'Client', 'Method', 'Amount (PKR)', 'Status'],
      list.map((r) => [r.number, showDate(r.date), r.client?.name, r.method, r.amount.toLocaleString(), r.cancelled ? 'Cancelled' : 'Paid']),
      'Total: PKR ' + list.filter((r) => !r.cancelled).reduce((s, r) => s + r.amount, 0).toLocaleString());

  const printOne = (r) =>
    printPage(`Payment Receipt ${r.number} - ${r.client?.name || ''}`, ['Item', 'Detail', 'SAR'], tripRows(r.trip),
      `${tripFooter(r.trip)} | Received: PKR ${r.amount.toLocaleString()} (${r.method}, ${showDate(r.date)})${r.cancelled ? ' - CANCELLED' : ''}`);

  async function cancel(id) {
    if (!window.confirm('Cancel this receipt?')) return;
    try {
      await api(`/receipts/${id}/cancel`, 'PATCH');
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  function whatsappLink(r) {
    const text = `Assalam o Alaikum ${r.client.name}\nPayment received: PKR ${r.amount.toLocaleString()}\nReceipt: ${r.number}\nHadi Umrah Group`;
    return `https://wa.me/${r.client.phone}?text=${encodeURIComponent(text)}`;
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Payment Receipts</h1>
          <p className="sub">Payments received from clients</p>
        </div>
        <div className="tools">
      <ExcelTools name="receipts" columns={['Phone', 'Amount', 'Method', 'Date', 'Note', 'No', 'Client', 'SAR']}
        rows={receipts.map((r) => ({ No: r.number, Client: r.client?.name, Phone: r.client?.phone, Amount: r.amount, Method: r.method, Date: r.date.slice(0, 10), Note: r.note, SAR: tripTotal(r.trip) }))}
        onRow={(r) => api('/receipts', 'POST', { client: findByPhone(clients, r.Phone), amount: Number(String(r.Amount).replace(/,/g, '')), method: r.Method || 'Cash', date: r.Date, note: r.Note })}
        onDone={() => load()} />
      <button onClick={() => print(receipts, 'All receipts')}>Print all</button>
        </div>
      </div>
      <Link to="/leads">Back to Leads</Link>

      <details className="panel" open={editing ? true : undefined}>
        <summary>+ New receipt</summary>
      <form onSubmit={save}>
        <select name="client" value={form.client} onChange={change} disabled={!!editing} required>
          <option value="">Select client</option>
          {clients.map((c) => (
            <option key={c._id} value={c._id}>{c.name} - {c.phone}</option>
          ))}
        </select>
        <input type="number" name="amount" min="1" placeholder="Amount (PKR)" value={form.amount} onChange={change} required />
        <select name="method" value={form.method} onChange={change}>
          <option>Cash</option>
          <option>Bank</option>
        </select>
        <label>Date <input type="date" name="date" value={form.date} onChange={change} /></label>
        <input name="note" placeholder="Note" value={form.note} onChange={change} />
        <TripFields trip={form.trip} onChange={(trip) => setForm({ ...form, trip })} />
        <button type="submit">{editing ? 'Update receipt' : 'Save receipt'}</button>
        {editing && <button type="button" onClick={() => { setEditing(null); setForm(emptyForm); }}>Cancel edit</button>}
      </form>
      </details>

      {error && <p>{error}</p>}

      <table className="receipts">
        <thead>
          <tr><th>No</th><th>Date</th><th>Client</th><th>Amount (PKR)</th><th>Method</th><th>Actions</th></tr>
        </thead>
        <tbody>
          {receipts.map((r) => (
            <tr key={r._id}>
              <td>{r.number}</td>
              <td>{new Date(r.date).toLocaleDateString('en-PK')}</td>
              <td>{r.client?.name}</td>
              <td>{r.amount.toLocaleString()}</td>
              <td>{r.method}</td>
              <td>
                <button onClick={() => startEdit(r)} className="icon Pencil" title="Edit"><Pencil size={15} /></button>
                <button onClick={() => remove(r._id)} className="icon Trash2" title="Delete"><Trash2 size={15} /></button>
                <button onClick={() => printOne(r)} className="icon Printer" title="Print"><Printer size={15} /></button>
                {r.cancelled ? (
                  'Cancelled'
                ) : (
                  <>
                    {r.client && <a href={whatsappLink(r)} target="_blank" rel="noreferrer" className="icon wa" title="WhatsApp"><MessageCircle size={15} /></a>}
                    <button onClick={() => cancel(r._id)} className="icon Ban" title="Cancel"><Ban size={15} /></button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}