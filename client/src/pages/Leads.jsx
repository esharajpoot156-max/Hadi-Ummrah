import { MessageCircle, Pencil, Printer, Trash2, UserCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import ExcelTools from '../ExcelTools';
import { printPage } from '../print';

const emptyForm = { name: '', phone: '', travelInterest: '' };

export default function Leads() {
  const [leads, setLeads] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('All');
  const [error, setError] = useState('');

  async function loadLeads() {
    const data = await api('/leads');
    setLeads(data.leads);
  }

  useEffect(() => {
    loadLeads().catch((err) => setError(err.message));
  }, []);

  // Run a request, then refresh the list
  async function run(path, method, body) {
    setError('');
    try {
      await api(path, method, body);
      await loadLeads();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  async function addLead(e) {
    e.preventDefault();
    if (await run('/leads', 'POST', form)) setForm(emptyForm);
  }

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  const print = (list, title) =>
    printPage(title, ['Name', 'Phone', 'Interest', 'Status'], list.map((x) => [x.name, x.phone, x.travelInterest, x.status]));

  const shown = leads.filter(
    (x) => (tab === 'All' || x.status === tab) && `${x.name} ${x.phone}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Leads</h1>
          <p className="sub">New inquiries and follow-ups</p>
        </div>
        <div className="tools">
      <ExcelTools name="leads" columns={['Name', 'Phone', 'Interest', 'Status']}
        rows={leads.map((x) => ({ Name: x.name, Phone: x.phone, Interest: x.travelInterest, Status: x.status }))}
        onRow={(r) => api('/leads', 'POST', { name: r.Name, phone: r.Phone, travelInterest: r.Interest, isClient: false })}
        onDone={() => loadLeads()} />
      <button onClick={() => print(leads, 'All leads')}>Print all</button>
        </div>
      </div>

      <details className="panel">
        <summary>+ Add lead</summary>
      <form onSubmit={addLead}>
        <input name="name" placeholder="Name" value={form.name} onChange={change} />
        <input name="phone" placeholder="Phone" value={form.phone} onChange={change} required />
        <input name="travelInterest" placeholder="Travel interest" value={form.travelInterest} onChange={change} />
        <button type="submit">Add lead</button>
      </form>
      </details>

      {error && <p>{error}</p>}

      <div className="filters">
        <input placeholder="Search leads..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="tools">
          {['All', 'New', 'Follow-up', 'Interested'].map((t) => (
            <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>
          ))}
        </div>
      </div>

      <table>
        <thead>
          <tr><th>Name</th><th>Phone</th><th>Interest</th><th>Status</th><th>Actions</th></tr>
        </thead>
        <tbody>
          {shown.map((lead) => (
            <tr key={lead._id}>
              <td><Link to={`/leads/${lead._id}`}>{lead.name || 'No name'}</Link></td>
              <td>{lead.phone}</td>
              <td>{lead.travelInterest}</td>
              <td><span className={`badge ${lead.status}`}>{lead.status}</span></td>
              <td>
                <a href={`https://wa.me/${lead.phone}`} target="_blank" rel="noreferrer" className="icon wa" title="WhatsApp"><MessageCircle size={15} /></a>
                <button onClick={() => print([lead], 'Lead detail')} className="icon Printer" title="Print"><Printer size={15} /></button>
                <Link to={`/leads/${lead._id}`} className="icon Pencil" title="Edit"><Pencil size={15} /></Link>
                <button onClick={() => run(`/leads/${lead._id}`, 'PATCH', { status: 'Converted' })} className="icon UserCheck" title="Move to Clients"><UserCheck size={15} /></button>
                <button onClick={() => window.confirm('Delete this lead?') && run(`/leads/${lead._id}`, 'DELETE')} className="icon Trash2" title="Delete"><Trash2 size={15} /></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}