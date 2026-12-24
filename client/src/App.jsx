import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Layout from './Layout';
import Dashboard from './pages/Dashboard';
import Leads from './pages/Leads';
import LeadDetail from './pages/LeadDetail';
import Clients from './pages/Clients';
import Quotations from './pages/Quotations';
import Receipts from './pages/Receipts';
import Accounts from './pages/AccountsHub';
import Vouchers from './pages/Vouchers';
import Staff from './pages/Staff';
import BulkWhatsApp from './pages/BulkWhatsApp';

// Pages that need login
function Private({ children }) {
  return localStorage.getItem('token') ? <Layout>{children}</Layout> : <Navigate to="/login" />;
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/leads" element={<Private><Leads /></Private>} />
        <Route path="/clients" element={<Private><Clients /></Private>} />
        <Route path="/quotations" element={<Private><Quotations /></Private>} />
        <Route path="/receipts" element={<Private><Receipts /></Private>} />
        <Route path="/accounts" element={<Private><Accounts /></Private>} />
        <Route path="/vouchers" element={<Private><Vouchers /></Private>} />
        <Route path="/leads/:id" element={<Private><LeadDetail /></Private>} />
        <Route path="/staff" element={<Private><Staff /></Private>} />
        <Route path="/whatsapp" element={<Private><BulkWhatsApp /></Private>} />
        <Route path="/dashboard" element={<Private><Dashboard /></Private>} />
        <Route path="*" element={<Navigate to="/dashboard" />} />
      </Routes>
    </BrowserRouter>
  );
}