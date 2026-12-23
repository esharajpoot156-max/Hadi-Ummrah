import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, UserPlus, Users, FileText, Ticket, Receipt, Wallet, MessageCircle, UserCog, LogOut } from 'lucide-react';
import { api } from './api';

const LINKS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/leads', icon: UserPlus, label: 'Leads' },
  { to: '/clients', icon: Users, label: 'Clients' },
  { to: '/quotations', icon: FileText, label: 'Quotations' },
  { to: '/vouchers', icon: Ticket, label: 'Vouchers' },
  { to: '/receipts', icon: Receipt, label: 'Receipts', admin: true },
  { to: '/accounts', icon: Wallet, label: 'Accounts', admin: true },
  { to: '/whatsapp', icon: MessageCircle, label: 'Bulk WhatsApp', admin: true },
  { to: '/staff', icon: UserCog, label: 'Staff', admin: true },
];

export default function Layout({ children }) {
  const [user, setUser] = useState(null);

  function logout() {
    localStorage.removeItem('token');
    window.location.href = '/login';
  }

  useEffect(() => {
    api('/auth/me').then((data) => setUser(data.user)).catch(logout);
  }, []);

  return (
    <div className="shell">
      <header>
        <div className="brand pill">
          <img src="/logo.jpg" alt="" />
          <strong>Hadi Umrah</strong>
        </div>
        <nav className="pill">
          {LINKS.filter((l) => !l.admin || user?.role === 'admin').map((l) => (
            <NavLink key={l.to} to={l.to}><l.icon size={16} /> {l.label}</NavLink>
          ))}
        </nav>
        <div className="user pill">
          <b>{user?.fullName?.[0]}</b>
          <span>{user?.fullName}<small>{user?.role}</small></span>
          <button onClick={logout} title="Logout"><LogOut size={16} /></button>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}