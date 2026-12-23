import { MessageCircle, Pencil, Printer, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import ExcelTools from '../ExcelTools';
import { printPage } from '../print';

const emptyForm = { name: '', phone: '', travelInterest: '' };

export default function Clients() {
  const [clients, setClients] = useState([]);
  const [form, setForm] = useState(emptyForm);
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
        <button type="submit">Add client</button>
      </form>
      </details>

      {error && <p>{error}</p>}

      <table>
        <thead>
          <tr><th>Name</th><th>Phone</th><th>Interest</th><th>Confirmed on</th><th>Actions</th></tr>
        </thead>
        <tbody>
          {clients.map((client) => (
            <tr key={client._id}>
              <td>{client.name}</td>
              <td>{client.phone}</td>
              <td>{client.travelInterest}</td>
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