import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, TrendingDown, Users, UserCheck, Plus } from 'lucide-react';
import { api } from '../api';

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

function Card({ title, value, prefix, icon: Icon, color = '' }) {
  return (
    <div className={`card stat ${color}`}>
      <div className="stat-top"><span>{title}</span><i><Icon size={16} /></i></div>
      <strong><Count to={value} prefix={prefix} /></strong>
    </div>
  );
}

function Chart({ months }) {
  const max = Math.max(1, ...months.flatMap((m) => [m.income, m.expense]));
  return (
    <div className="card">
      <h3>Profit and Loss</h3>
      <p className="sub"><i className="dot in" /> Income <i className="dot out" /> Expenses (last 6 months)</p>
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
  );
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
  const { leads, clients, accounts, name } = data;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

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

  return (
    <div>
      <h1>{greeting}, {name}</h1>
      <p className="sub">Stay on top of your leads, payments and accounts.</p>

      <div className={accounts ? 'hero' : ''}>
        {accounts && (
          <div className="card balance">
            <span className="sub">Total Balance</span>
            <strong><Count to={accounts.balance} prefix="PKR " /></strong>
            <div className="tools">
              <Link className="primary dark" to="/receipts"><Plus size={16} /> Receipt</Link>
              <Link className="primary soft" to="/accounts"><Plus size={16} /> Expense</Link>
            </div>
          </div>
        )}
        <div className="stats">
          {accounts && (
            <>
              <Card title="Total Income" value={accounts.totalCredit} prefix="PKR " icon={TrendingUp} color="hot" />
              <Card title="Total Expenses" value={accounts.totalDebit} prefix="PKR " icon={TrendingDown} />
            </>
          )}
          <Card title="Open Leads" value={leads.length} icon={Users} />
          <Card title="Clients" value={clients.length} icon={UserCheck} />
        </div>
        {accounts && <Chart months={monthly(accounts)} />}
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