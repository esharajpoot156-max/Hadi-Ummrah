import { MessageCircle, Pencil, Printer, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import TripFields, { emptyTrip, toTrip, tripRows, tripFooter, tripTotal } from '../TripFields';
import ExcelTools, { findByPhone } from '../ExcelTools';
import { printPage } from '../print';

const emptyPassenger = { name: '', passportNo: '' };
const emptyForm = {
  client: '', passengers: [emptyPassenger], departureDate: '', returnDate: '',
  flight: '', transport: '', note: '', trip: emptyTrip,
};

export default function Vouchers() {
  const [vouchers, setVouchers] = useState([]);
  const [clients, setClients] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  async function load() {
    const v = await api('/vouchers');
    const c = await api('/leads?clients=true');
    setVouchers(v.vouchers);
    setClients(c.leads);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function changePassenger(index, e) {
    const passengers = form.passengers.map((p, i) => (i === index ? { ...p, [e.target.name]: e.target.value } : p));
    setForm({ ...form, passengers });
  }

  function stopEdit() {
    setEditing(null);
    setForm(emptyForm);
  }

  function startEdit(v) {
    setEditing(v._id);
    setForm({
      client: v.client?._id || '',
      passengers: v.passengers.map((p) => ({ name: p.name, passportNo: p.passportNo || '' })),
      departureDate: v.departureDate?.slice(0, 10) || '',
      returnDate: v.returnDate?.slice(0, 10) || '',
      flight: v.flight || '',
      trip: toTrip({ makkahHotel: v.makkahHotel?.name, madinahHotel: v.madinahHotel?.name, ...v.trip }),
      transport: v.transport || '',
      note: v.note || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function removePassenger(index) {
    setForm({ ...form, passengers: form.passengers.filter((p, i) => i !== index) });
  }

  async function save(e) {
    e.preventDefault();
    setError('');
    try {
      const body = { ...form, makkahHotel: { name: form.trip.makkahHotel }, madinahHotel: { name: form.trip.madinahHotel } };
      if (editing) await api(`/vouchers/${editing}`, 'PATCH', body);
      else await api('/vouchers', 'POST', body);
      stopEdit();
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(id) {
    if (!window.confirm('Delete this voucher?')) return;
    try {
      await api(`/vouchers/${id}`, 'DELETE');
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const showDate = (date) => (date ? new Date(date).toLocaleDateString('en-PK') : '-');

  const print = (list, title) =>
    printPage(title, ['No', 'Client', 'Passengers', 'Departure', 'Return', 'Flight', 'Makkah', 'Madinah', 'Transport'],
      list.map((v) => [v.number, v.client?.name, v.passengers.map((p) => `${p.name} ${p.passportNo || ''}`).join(', '),
        showDate(v.departureDate), showDate(v.returnDate), v.flight, v.makkahHotel?.name, v.madinahHotel?.name, v.transport]));

  const printOne = (v) =>
    printPage(`Umrah Voucher ${v.number} - ${v.client?.name || ''}`, ['Item', 'Detail', 'SAR'],
      [
        ...v.passengers.map((p) => ['Passenger', `${p.name} ${p.passportNo || ''}`, '']),
        ['Travel', `${showDate(v.departureDate)} to ${showDate(v.returnDate)} ${v.flight || ''}`, ''],
        ...tripRows(v.trip),
      ], tripFooter(v.trip));

  function whatsappLink(v) {
    const text = `Assalam o Alaikum ${v.client.name}\nUmrah Voucher ${v.number}\nDeparture: ${showDate(v.departureDate)}\nReturn: ${showDate(v.returnDate)}\nMakkah: ${v.makkahHotel?.name || '-'}\nMadinah: ${v.madinahHotel?.name || '-'}\nHadi Umrah Group`;
    return `https://wa.me/${v.client.phone}?text=${encodeURIComponent(text)}`;
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Umrah Vouchers</h1>
          <p className="sub">Travel, hotel and transport details</p>
        </div>
        <div className="tools">
      <ExcelTools name="vouchers" columns={['Phone', 'Passenger', 'PassportNo', 'Departure', 'Return', 'Flight', 'No', 'Client', 'SAR']}
        rows={vouchers.map((v) => ({ No: v.number, Client: v.client?.name, Phone: v.client?.phone, Passenger: v.passengers.map((p) => p.name).join(', '), PassportNo: v.passengers.map((p) => p.passportNo).join(', '), Departure: v.departureDate?.slice(0, 10), Return: v.returnDate?.slice(0, 10), Flight: v.flight, SAR: tripTotal(v.trip) }))}
        onRow={(r) => api('/vouchers', 'POST', { client: findByPhone(clients, r.Phone), passengers: [{ name: r.Passenger, passportNo: r.PassportNo }], departureDate: r.Departure, returnDate: r.Return || undefined, flight: r.Flight })}
        onDone={() => load()} />
      <button onClick={() => print(vouchers, 'All vouchers')}>Print all</button>
        </div>
      </div>
      <Link to="/leads">Back to Leads</Link>

      <details className="panel" open={editing ? true : undefined}>
        <summary>+ New voucher</summary>
      <form onSubmit={save}>
        <select name="client" value={form.client} onChange={change} disabled={!!editing} required>
          <option value="">Select client</option>
          {clients.map((c) => (
            <option key={c._id} value={c._id}>{c.name} - {c.phone}</option>
          ))}
        </select>

        {form.passengers.map((p, i) => (
          <div key={i}>
            <input name="name" placeholder="Passenger name" value={p.name} onChange={(e) => changePassenger(i, e)} required />
            <input name="passportNo" placeholder="Passport no" value={p.passportNo} onChange={(e) => changePassenger(i, e)} />
            {form.passengers.length > 1 && <button type="button" onClick={() => removePassenger(i)}>Remove</button>}
          </div>
        ))}
        <button type="button" onClick={() => setForm({ ...form, passengers: [...form.passengers, emptyPassenger] })}>
          Add passenger
        </button>

        <label>Departure <input type="date" name="departureDate" value={form.departureDate} onChange={change} required /></label>
        <label>Return <input type="date" name="returnDate" value={form.returnDate} onChange={change} /></label>
        <input name="flight" placeholder="Flight" value={form.flight} onChange={change} />
        <input name="transport" placeholder="Transport" value={form.transport} onChange={change} />
        <input name="note" placeholder="Note" value={form.note} onChange={change} />
        <TripFields trip={form.trip} onChange={(trip) => setForm({ ...form, trip })} />
        <button type="submit">{editing ? 'Update voucher' : 'Save voucher'}</button>
        {editing && <button type="button" onClick={stopEdit}>Cancel edit</button>}
      </form>
      </details>

      {error && <p>{error}</p>}

      <table className="cards">
        <thead>
          <tr><th>No</th><th>Client</th><th>Passengers</th><th>Departure</th><th>Actions</th></tr>
        </thead>
        <tbody>
          {vouchers.map((v) => (
            <tr key={v._id}>
              <td>{v.number}</td>
              <td>{v.client?.name}</td>
              <td>{v.passengers.length}</td>
              <td>{showDate(v.departureDate)}</td>
              <td>
                {v.client && <a href={whatsappLink(v)} target="_blank" rel="noreferrer" className="icon wa" title="WhatsApp"><MessageCircle size={15} /></a>}
                <button onClick={() => startEdit(v)} className="icon Pencil" title="Edit"><Pencil size={15} /></button>
                <button onClick={() => remove(v._id)} className="icon Trash2" title="Delete"><Trash2 size={15} /></button>
                <button onClick={() => printOne(v)} className="icon Printer" title="Print"><Printer size={15} /></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}