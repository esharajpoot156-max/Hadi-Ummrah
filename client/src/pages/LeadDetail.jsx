import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';

const STATUSES = ['New', 'Assigned', 'Contacted', 'Interested', 'Follow-up', 'Booked', 'Lost'];

export default function LeadDetail() {
  const { id } = useParams();
  const [lead, setLead] = useState(null);
  const [form, setForm] = useState(null);
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');
  const [agents, setAgents] = useState([]);

  function show(data) {
    const l = data.lead;
    setLead(l);
    setForm({
      name: l.name,
      phone: l.phone,
      travelInterest: l.travelInterest,
      status: l.status,
      followUpAt: l.followUpAt ? l.followUpAt.slice(0, 10) : '',
    });
  }

  useEffect(() => {
    api(`/leads/${id}`).then(show).catch((err) => setMessage(err.message));
  }, [id]);

  // The users list is admin only, so for an agent this stays empty
  useEffect(() => {
    api('/users')
      .then((data) => setAgents(data.users.filter((u) => u.role === 'agent' && u.isActive)))
      .catch(() => setAgents([]));
  }, []);

  async function assign(e) {
    const agentId = e.target.value;
    try {
      show(await api(`/leads/${id}`, 'PATCH', { assignedTo: agentId ? [agentId] : [] }));
      setMessage('Lead assigned');
    } catch (err) {
      setMessage(err.message);
    }
  }

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function save(e) {
    e.preventDefault();
    try {
      show(await api(`/leads/${id}`, 'PATCH', form));
      setMessage('Saved');
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function addNote(e) {
    e.preventDefault();
    try {
      const data = await api(`/leads/${id}/notes`, 'POST', { text: note });
      setLead(data.lead);
      setNote('');
      setMessage('Note added');
    } catch (err) {
      setMessage(err.message);
    }
  }

  if (!lead) return <p>{message || 'Loading...'}</p>;

  return (
    <div>
      <h1>{lead.name || lead.phone}</h1>
      <Link to="/leads">Back to Leads</Link>
      {message && <p>{message}</p>}

      <form onSubmit={save}>
        <input name="name" placeholder="Name" value={form.name} onChange={change} />
        <input name="phone" placeholder="Phone" value={form.phone} onChange={change} required />
        <input name="travelInterest" placeholder="Travel interest" value={form.travelInterest} onChange={change} />
        <select name="status" value={form.status} onChange={change}>
          {/* A client keeps the Converted status */}
          {lead.status === 'Converted' ? <option>Converted</option> : STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <label>Follow-up <input type="date" name="followUpAt" value={form.followUpAt} onChange={change} /></label>
        <button type="submit">Save</button>
      </form>

      {agents.length > 0 && (
        <label>
          Assigned agent{' '}
          <select value={lead.assignedTo[0] || ''} onChange={assign}>
            <option value="">Not assigned</option>
            {agents.map((a) => (
              <option key={a._id} value={a._id}>{a.fullName}</option>
            ))}
          </select>
        </label>
      )}

      <h2>Call notes</h2>
      <form onSubmit={addNote}>
        <textarea placeholder="Write call note" value={note} onChange={(e) => setNote(e.target.value)} required />
        <button type="submit">Add note</button>
      </form>

      <ul>
        {[...lead.notes].reverse().map((n) => (
          <li key={n._id}>
            {new Date(n.createdAt).toLocaleString('en-PK')}: {n.text}
          </li>
        ))}
      </ul>
    </div>
  );
}