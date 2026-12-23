import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function BulkWhatsApp() {
  const [type, setType] = useState('leads');
  const [contacts, setContacts] = useState([]);
  const [selected, setSelected] = useState([]);
  const [template, setTemplate] = useState('');
  const [language, setLanguage] = useState('en_US');
  const [results, setResults] = useState([]);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setSelected([]);
    setContacts([]);
    api(type === 'clients' ? '/leads?clients=true' : '/leads')
      .then((data) => setContacts(data.leads))
      .catch((err) => setMessage(err.message));
  }, [type]);

  function toggle(id) {
    if (selected.includes(id)) setSelected(selected.filter((x) => x !== id));
    else if (selected.length < 100) setSelected([...selected, id]);
  }

  async function send(e) {
    e.preventDefault();
    if (!window.confirm(`Send to ${selected.length} contacts?`)) return;

    setSending(true);
    setMessage('');
    setResults([]);
    try {
      const data = await api('/whatsapp/send', 'POST', { leadIds: selected, template, language });
      setResults(data.campaign.results);
      const sent = data.campaign.results.filter((r) => r.ok).length;
      setMessage(`${sent} accepted, ${data.campaign.results.length - sent} failed`);
      setSelected([]);
    } catch (err) {
      setMessage(err.message);
    }
    setSending(false);
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Bulk WhatsApp</h1>
          <p className="sub">Send an approved template to up to 100 contacts</p>
        </div>
        <div className="tools">
        </div>
      </div>
      <Link to="/leads">Back to Leads</Link>

      <form onSubmit={send}>
        <input placeholder="Template name" value={template} onChange={(e) => setTemplate(e.target.value)} required />
        <input placeholder="Language code" value={language} onChange={(e) => setLanguage(e.target.value)} required />
        <button type="submit" disabled={sending || selected.length === 0}>
          {sending ? 'Sending...' : `Send (${selected.length})`}
        </button>
      </form>

      {message && <p>{message}</p>}
      {results.filter((r) => !r.ok).map((r) => (
        <p key={r.phone}>{r.phone}: {r.error}</p>
      ))}

      <select value={type} onChange={(e) => setType(e.target.value)}>
        <option value="leads">Leads</option>
        <option value="clients">Clients</option>
      </select>
      <button type="button" onClick={() => setSelected(contacts.slice(0, 100).map((c) => c._id))}>Select first 100</button>
      <button type="button" onClick={() => setSelected([])}>Clear</button>

      <ul>
        {contacts.map((c) => (
          <li key={c._id}>
            <label>
              <input type="checkbox" checked={selected.includes(c._id)} onChange={() => toggle(c._id)} />
              {c.name || 'No name'} - {c.phone}
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}