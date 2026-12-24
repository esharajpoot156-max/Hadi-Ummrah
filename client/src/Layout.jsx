import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, UserPlus, Users, FileText, Ticket, Receipt, Wallet, MessageCircle, UserCog, LogOut, Moon, Sun, Menu } from 'lucide-react';
import { api } from './api';
import './effects';

const LINKS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/leads', label: 'Leads Management', icon: UserPlus, count: 'leads' },
  { to: '/clients', label: 'Clients Management', icon: Users, count: 'clients' },
  { to: '/quotations', label: 'Quotations', icon: FileText },
  { to: '/vouchers', label: 'Umrah Vouchers', icon: Ticket },
  { to: '/receipts', label: 'Payment Receipts', icon: Receipt, admin: true },
  { to: '/accounts', label: 'Accounts', icon: Wallet, admin: true },
  { to: '/whatsapp', label: 'WhatsApp Messaging', icon: MessageCircle, admin: true },
  { to: '/staff', label: 'Staff', icon: UserCog, admin: true },
];

export default function Layout({ children }) {
  const [user, setUser] = useState(null);
  const [counts, setCounts] = useState({});
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');

  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('theme', theme);
  }, [theme]);

  function logout() {
    localStorage.removeItem('token');
    window.location.href = import.meta.env.BASE_URL + 'login';
  }

  useEffect(() => {
    api('/auth/me').then((d) => setUser(d.user)).catch(logout);
    Promise.all([api('/leads'), api('/leads?clients=true')])
      .then(([l, c]) => setCounts({ leads: l.leads.length, clients: c.leads.length }))
      .catch(() => {});
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

  return (
    <div className="shell">
      {open && <div className="backdrop" onClick={() => setOpen(false)} />}
      <aside className={open ? 'sidebar open' : 'sidebar'} onClick={(e) => e.target.closest('a') && setOpen(false)}>
        <div className="brand">
          <img src={`${import.meta.env.BASE_URL}logo.jpg`} alt="" />
          <div><strong>Hadi Umrah</strong><p className="sub">Executive CRM</p></div>
        </div>
        <nav>
          {LINKS.filter((l) => !l.admin || user?.role === 'admin').map((l) => (
            <NavLink key={l.to} to={l.to}>
              <l.icon size={18} /> <span>{l.label}</span>
              {l.count && counts[l.count] > 0 && <em>{counts[l.count]}</em>}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="content">
        <header>
          <button className="menu" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
          <div>
            <h2>{greeting}, {user?.fullName}</h2>
            <p className="sub">{new Date().toDateString()} · Hadi Umrah Group</p>
          </div>
          <div className="user">
            <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} title="Light or dark">
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <b>{user?.fullName?.[0]}</b>
            <span>{user?.fullName}<p className="sub">{user?.role}</p></span>
            <button onClick={logout} title="Logout"><LogOut size={17} /></button>
          </div>
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}