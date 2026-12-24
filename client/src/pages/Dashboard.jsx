import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Users, Plane } from 'lucide-react';
import { api } from '../api';
import BalanceChart from '../BalanceChart';

const money = (n) => 'PKR ' + n.toLocaleString();
const monthKey = (d) => new Date(d).getFullYear() + '-' + new Date(d).getMonth();

// Last 6 months with income and expense totals
function monthly(accounts) {
  const now = new Date();
  return [5, 4, 3, 2, 1, 0].map((back) => {
    const date = new Date(now.getFullYear(), now.getMonth() - back, 1);
    const total = (list) => list.filter((x) => monthKey(x.date) === monthKey(date)).reduce((s, x) => s + x.amount, 0);
    return {
      label: date.toLocaleString('en', { month: 'short' }),
      income: total(accounts.credits),
      expense: total(accounts.debits),
    };
  });
}

function Count({ to, prefix = '' }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let frame;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min(Math.max((now - start) / 900, 0), 1);
      setN(Math.round(to * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [to]);
  return prefix + n.toLocaleString();
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      const { user } = await api('/auth/me');
      const leads = (await api('/leads')).leads;
      const clients = (await api('/leads?clients=true')).leads;
      // Money figures are for admin only
      const accounts = user.role === 'admin' ? await api('/accounts') : null;
      setData({ leads, clients, accounts, name: user.fullName });
    }
    load().catch((err) => setError(err.message));
  }, []);

  if (!data) return <p>{error || 'Loading...'}</p>;
  const { leads, clients, accounts } = data;

  const activities = accounts
    ? [
        ...accounts.credits.map((c) => ({ ...c, type: 'Income', title: c.number ? `${c.number} - ${c.client?.name || ''}` : c.title })),
        ...accounts.debits.map((d) => ({ ...d, type: 'Expense' })),
      ]
        .filter((a) => filter === 'All' || a.type === filter)
        .filter((a) => a.title.toLowerCase().includes(search.toLowerCase()))
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 8)
    : [];

  const income = accounts?.totalCredit || 0;
  const spent = accounts?.totalDebit || 0;
  const used = income ? Math.min(Math.round((spent / income) * 100), 100) : 0;
  const months = accounts ? monthly(accounts) : [];
  const max = Math.max(1, ...months.flatMap((m) => [m.income, m.expense]));

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Overview</h1>
          <p className="sub">Leads, payments and accounts at a glance</p>
        </div>
        {accounts && <Link className="primary" to="/receipts"><Plus size={16} /> New receipt</Link>}
      </div>

      <div className="bento">
        {accounts && (
          <>
            <BalanceChart accounts={accounts} />
            <Link to="/receipts" className="card hot">
              <span className="sub">Total income</span>
              <strong><Count to={income} prefix="PKR " /></strong>
              <div className="art eq">{[40, 70, 55, 90, 65, 100].map((h, i) => <b key={i} style={{ height: h + '%', animationDelay: i * 0.15 + 's' }} />)}</div>
            </Link>
            <Link to="/accounts" className="card t-rose">
              <span className="sub">Expenses</span>
              <strong><Count to={spent} prefix="PKR " /></strong>
              <div className="art donut" style={{ '--p': used + '%' }}><span>{used}%</span></div>
              <small className="sub">of income</small>
            </Link>
          </>
        )}

        <Link to="/leads" className="card t-green">
          <span className="sub">Open leads</span>
          <strong><Count to={leads.length} /></strong>
          <div className="art radar"><Users size={20} /></div>
        </Link>
        <Link to="/clients" className="card t-amber">
          <span className="sub">Clients</span>
          <strong><Count to={clients.length} /></strong>
          <div className="art faces">
            {clients.slice(0, 5).map((c, i) => <b key={c._id} style={{ animationDelay: i * 0.2 + 's' }}>{c.name?.[0] || '?'}</b>)}
          </div>
        </Link>
        {accounts && (
          <Link to="/clients" className="card t-rose">
            <span className="sub">Pending payments</span>
            <strong><Count to={clients.reduce((s, c) => s + Math.max((c.packagePrice || 0) - (c.paid || 0), 0), 0)} prefix="PKR " /></strong>
          </Link>
        )}
        <Link to="/vouchers" className={accounts ? 'card' : 'card wide'}>
          <span className="sub">Umrah vouchers</span>
          <strong>Lahore to Jeddah</strong>
          <div className="art route"><Plane size={22} /></div>
        </Link>

        {accounts && (
          <div className="card full">
            <h3>Income vs expenses</h3>
            <p className="sub"><i className="dot in" /> Income <i className="dot out" /> Expenses, last 6 months</p>
            <div className="bars">
              {months.map((m) => (
                <div key={m.label}>
                  <div className="pair">
                    <span className="in" title={money(m.income)} style={{ height: (m.income / max) * 100 + '%' }} />
                    <span className="out" title={money(m.expense)} style={{ height: (m.expense / max) * 100 + '%' }} />
                  </div>
                  <small>{m.label}</small>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {accounts && (
        <>
          <div className="card">
            <div className="page-head">
              <h3>Recent Activities</h3>
              <div className="tools">
                <input placeholder="Filter activities..." value={search} onChange={(e) => setSearch(e.target.value)} />
                {['All', 'Income', 'Expense'].map((f) => (
                  <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{f}</button>
                ))}
              </div>
            </div>
            <table>
              <thead><tr><th>Transaction</th><th>Category</th><th>Date</th><th>Amount</th></tr></thead>
              <tbody>
                {activities.map((a) => (
                  <tr key={a._id}>
                    <td>{a.title}</td>
                    <td>{a.type}</td>
                    <td>{new Date(a.date).toLocaleDateString('en-PK')}</td>
                    <td>{money(a.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}