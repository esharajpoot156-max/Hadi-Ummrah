import { MessageCircle, Pencil, Printer, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import ExcelTools from '../ExcelTools';
import { printPage } from '../print';

const emptyForm = { name: '', phone: '', travelInterest: '', packagePrice: '' };
const money = (n) => 'PKR ' + (n || 0).toLocaleString();

export default function Clients() {
  const [clients, setClients] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState('');
  const [tab] = useState('All');
  const [error, setError] = useState('');

  async function load() {
    const data = await api('/leads?clients=true');
    setClients(data.leads);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function addClient(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/leads', 'POST', { ...form, isClient: true });
      setForm(emptyForm);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(id) {
    if (!window.confirm('Delete this client?')) return;
    setError('');
    try {
      await api(`/leads/${id}`, 'DELETE');
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const print = (list, title) =>
    printPage(title, ['Name', 'Phone', 'Interest', 'Status'], list.map((x) => [x.name, x.phone, x.travelInterest, x.status]));

  const shown = clients.filter(
    (x) => (tab === 'All' || x.status === tab) && `${x.name} ${x.phone}`.toLowerCase().includes(search.toLowerCase())
  );

  async function savePrice(client, value) {
    if (Number(value) === (client.packagePrice || 0)) return;
    try {
      await api(`/leads/${client._id}`, 'PATCH', { packagePrice: Number(value) });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  // paid is sent only to the admin
  const isAdmin = clients.some((c) => c.paid !== undefined);
  const total = clients.reduce((s, c) => s + (c.packagePrice || 0), 0);
  const paid = clients.reduce((s, c) => s + (c.paid || 0), 0);
  const pending = clients.reduce((s, c) => s + Math.max((c.packagePrice || 0) - (c.paid || 0), 0), 0);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Clients</h1>
          <p className="sub">Confirmed bookings</p>
        </div>
        <div className="tools">
      <ExcelTools name="clients" columns={['Name', 'Phone', 'Interest', 'Status']}
        rows={clients.map((x) => ({ Name: x.name, Phone: x.phone, Interest: x.travelInterest, Status: x.status }))}
        onRow={(r) => api('/leads', 'POST', { name: r.Name, phone: r.Phone, travelInterest: r.Interest, isClient: true })}
        onDone={() => load()} />
      <button onClick={() => print(clients, 'All clients')}>Print all</button>
        </div>
      </div>
      <Link to="/leads">Back to Leads</Link>

      <details className="panel">
        <summary>+ Add client</summary>
      <form onSubmit={addClient}>
        <input name="name" placeholder="Name" value={form.name} onChange={change} required />
        <input name="phone" placeholder="Phone" value={form.phone} onChange={change} required />
        <input name="travelInterest" placeholder="Travel interest" value={form.travelInterest} onChange={change} />
        <input name="packagePrice" type="number" min="0" placeholder="Package price (PKR)" value={form.packagePrice} onChange={change} />
        <button type="submit">Add client</button>
      </form>
      </details>

      {error && <p>{error}</p>}

      {isAdmin && (
        <div className="summary">
          <div className="card stat"><div className="stat-top">Total packages</div><strong>{money(total)}</strong></div>
          <div className="card stat"><div className="stat-top">Received</div><strong>{money(paid)}</strong></div>
          <div className="card stat hot"><div className="stat-top">Pending</div><strong>{money(pending)}</strong></div>
        </div>
      )}

      <div className="filters">
        <input placeholder="Search clients..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <table>
        <thead>
          <tr><th>Name</th><th>Phone</th><th>Interest</th><th>Package price</th>{isAdmin && <><th>Received</th><th>Pending</th></>}<th>Confirmed on</th><th>Actions</th></tr>
        </thead>
        <tbody>
          {shown.map((client) => (
            <tr key={client._id}>
              <td>{client.name}</td>
              <td>{client.phone}</td>
              <td>{client.travelInterest}</td>
              <td>
                <input className="price" type="number" min="0" aria-label="Package price" key={client.packagePrice}
                  defaultValue={client.packagePrice || ''} placeholder="Set price" onBlur={(e) => savePrice(client, e.target.value)} />
              </td>
              {isAdmin && (
                <>
                  <td>{money(client.paid)}</td>
                  <td>
                    {!client.packagePrice ? '-' : client.packagePrice > client.paid
                      ? <span className="badge debit">{money(client.packagePrice - client.paid)}</span>
                      : <span className="badge credit">Fully paid</span>}
                  </td>
                </>
              )}
              <td>{new Date(client.convertedAt).toLocaleDateString('en-PK')}</td>
              <td>
                <a href={`https://wa.me/${client.phone}`} target="_blank" rel="noreferrer" className="icon wa" title="WhatsApp"><MessageCircle size={15} /></a>
                <button onClick={() => print([client], 'Client detail')} className="icon Printer" title="Print"><Printer size={15} /></button>
                <Link to={`/leads/${client._id}`} className="icon Pencil" title="Edit"><Pencil size={15} /></Link>
                <button onClick={() => remove(client._id)} className="icon Trash2" title="Delete"><Trash2 size={15} /></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}