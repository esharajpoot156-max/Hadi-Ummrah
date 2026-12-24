import { MessageCircle, Pencil, Printer, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { printPage } from '../print';
import ExcelTools, { findByPhone } from '../ExcelTools';

const emptyItem = { description: '', qty: 1, rate: '' };
const emptyForm = { lead: '', packageTitle: '', validUntil: '', discount: 0, items: [emptyItem] };

export default function Quotations() {
  const [quotations, setQuotations] = useState([]);
  const [leads, setLeads] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  async function load() {
    const q = await api('/quotations');
    const l = await api('/leads');
    setQuotations(q.quotations);
    setLeads(l.leads);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function changeItem(index, e) {
    const items = form.items.map((item, i) => (i === index ? { ...item, [e.target.name]: e.target.value } : item));
    setForm({ ...form, items });
  }

  function startEdit(q) {
    setEditing(q);
    setForm({
      lead: q.lead?._id || '',
      packageTitle: q.packageTitle,
      validUntil: q.validUntil ? q.validUntil.slice(0, 10) : '',
      discount: q.discount,
      items: q.items.map(({ description, qty, rate }) => ({ description, qty, rate })),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function stopEdit() {
    setEditing(null);
    setForm(emptyForm);
  }

  function removeItem(index) {
    setForm({ ...form, items: form.items.filter((item, i) => i !== index) });
  }

  async function save(e) {
    e.preventDefault();
    setError('');
    try {
      if (editing) await api(`/quotations/${editing._id}`, 'PATCH', form);
      else await api('/quotations', 'POST', form);
      stopEdit();
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(id) {
    if (!window.confirm('Delete this quotation?')) return;
    try {
      await api(`/quotations/${id}`, 'DELETE');
      if (editing?._id === id) stopEdit();
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const printOne = (q) =>
    printPage(`Quotation ${q.number} - ${q.lead?.name || ''}`, ['Description', 'Qty', 'Rate', 'Amount'],
      q.items.map((i) => [i.description, i.qty, i.rate.toLocaleString(), (i.qty * i.rate).toLocaleString()]),
      `${q.packageTitle} | Discount: ${q.discount.toLocaleString()} | TOTAL: PKR ${q.total.toLocaleString()}`);

  function whatsappLink(q) {
    const text = `Assalam o Alaikum ${q.lead.name}\nQuotation ${q.number}\nPackage: ${q.packageTitle}\nTotal: PKR ${q.total.toLocaleString()}`;
    return `https://wa.me/${q.lead.phone}?text=${encodeURIComponent(text)}`;
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Quotations</h1>
          <p className="sub">Umrah package offers</p>
        </div>
        <div className="tools">
      <ExcelTools name="quotations" columns={['Phone', 'Package', 'Description', 'Qty', 'Rate', 'Discount', 'No', 'Total']}
        rows={quotations.map((q) => ({ No: q.number, Phone: q.lead?.phone, Package: q.packageTitle, Description: q.items.map((i) => i.description).join(', '), Discount: q.discount, Total: q.total }))}
        onRow={(r) => api('/quotations', 'POST', { lead: findByPhone(leads, r.Phone), packageTitle: r.Package, discount: Number(String(r.Discount).replace(/,/g, '')), items: [{ description: r.Description, qty: Number(String(r.Qty).replace(/,/g, '')), rate: Number(String(r.Rate).replace(/,/g, '')) }] })}
        onDone={() => load()} />
        </div>
      </div>
      <Link to="/leads">Back to Leads</Link>

      <details className="panel" open={editing ? true : undefined}>
        <summary>+ New quotation</summary>
      <form onSubmit={save}>
        <select name="lead" value={form.lead} onChange={change} disabled={!!editing} required>
          <option value="">Select lead</option>
          {editing?.lead && !leads.some((l) => l._id === editing.lead._id) && (
            <option value={editing.lead._id}>{editing.lead.name}</option>
          )}
          {leads.map((l) => (
            <option key={l._id} value={l._id}>{l.name} - {l.phone}</option>
          ))}
        </select>
        <input name="packageTitle" placeholder="Package title" value={form.packageTitle} onChange={change} required />
        <label>Valid until <input type="date" name="validUntil" value={form.validUntil} onChange={change} /></label>

        {form.items.map((item, i) => (
          <div key={i}>
            <input name="description" placeholder="Description" value={item.description} onChange={(e) => changeItem(i, e)} required />
            <input name="qty" type="number" min="1" placeholder="Qty" value={item.qty} onChange={(e) => changeItem(i, e)} required />
            <input name="rate" type="number" min="0" placeholder="Rate (PKR)" value={item.rate} onChange={(e) => changeItem(i, e)} required />
            {form.items.length > 1 && <button type="button" onClick={() => removeItem(i)}>Remove</button>}
          </div>
        ))}
        <button type="button" onClick={() => setForm({ ...form, items: [...form.items, emptyItem] })}>Add item</button>

        <label>Discount <input type="number" min="0" name="discount" value={form.discount} onChange={change} /></label>
        <button type="submit">{editing ? 'Update quotation' : 'Save quotation'}</button>
        {editing && <button type="button" onClick={stopEdit}>Cancel edit</button>}
      </form>
      </details>

      {error && <p>{error}</p>}

      <table className="cards">
        <thead>
          <tr><th>No</th><th>Customer</th><th>Package</th><th>Total (PKR)</th><th>Actions</th></tr>
        </thead>
        <tbody>
          {quotations.map((q) => (
            <tr key={q._id}>
              <td>{q.number}</td>
              <td>{q.lead?.name}</td>
              <td>{q.packageTitle}</td>
              <td>{q.total.toLocaleString()}</td>
              <td>
                {q.lead && <a href={whatsappLink(q)} target="_blank" rel="noreferrer" className="icon wa" title="WhatsApp"><MessageCircle size={15} /></a>}
                <button onClick={() => startEdit(q)} className="icon Pencil" title="Edit"><Pencil size={15} /></button>
                <button onClick={() => remove(q._id)} className="icon Trash2" title="Delete"><Trash2 size={15} /></button>
                <button onClick={() => printOne(q)} className="icon Printer" title="Print"><Printer size={15} /></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}