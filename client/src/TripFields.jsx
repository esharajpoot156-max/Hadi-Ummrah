const ROUTES = ['Jeddah to Makkah', 'Makkah to Madinah', 'Madinah to Makkah', 'Makkah to Jeddah'];
const VEHICLES = ['Bus', 'Car', 'Hiace', 'GMC', 'Coaster', 'Train'];

export const emptyTrip = {
  makkahHotel: '', makkahDistance: '', makkahSar: '', madinahHotel: '', madinahDistance: '', madinahSar: '',
  transport: ROUTES.map((route) => ({ route, vehicle: '', sar: '' })), visaRate: '', persons: 1, sarRate: '',
};

// Fill the form again when editing a saved record
export const toTrip = (saved = {}) => ({
  ...emptyTrip,
  ...saved,
  transport: emptyTrip.transport.map((leg) => ({ ...leg, ...saved.transport?.find((t) => t.route === leg.route) })),
});

export function tripTotal(t = {}) {
  const transport = (t.transport || []).reduce((s, l) => s + Number(l.sar || 0), 0);
  return Number(t.makkahSar || 0) + Number(t.madinahSar || 0) + transport + Number(t.visaRate || 0) * Number(t.persons || 1);
}

// Rows and total line for printing
export function tripRows(t = {}) {
  const hotel = (city, name, distance, sar) => [`${city} hotel`, `${name || '-'} (distance: ${distance || '-'})`, sar || 0];
  return [
    hotel('Makkah', t.makkahHotel, t.makkahDistance, t.makkahSar),
    hotel('Madinah', t.madinahHotel, t.madinahDistance, t.madinahSar),
    ...(t.transport || []).filter((l) => l.vehicle || l.sar).map((l) => [l.route, l.vehicle || '-', l.sar || 0]),
    ['Umrah visa', `${t.visaRate || 0} x ${t.persons || 1} person(s)`, Number(t.visaRate || 0) * Number(t.persons || 1)],
  ];
}

export function tripFooter(t = {}) {
  const sar = tripTotal(t);
  const pkr = t.sarRate ? ` | PKR ${Math.round(sar * t.sarRate).toLocaleString()} (rate ${t.sarRate})` : '';
  return `Total: SAR ${sar.toLocaleString()}${pkr}`;
}

export default function TripFields({ trip, onChange }) {
  const set = (key, value) => onChange({ ...trip, [key]: value });
  const setLeg = (i, key, value) => set('transport', trip.transport.map((l, n) => (n === i ? { ...l, [key]: value } : l)));
  const field = (key, label, type = 'text') => (
    <input type={type} min="0" placeholder={label} title={label} value={trip[key] ?? ''} onChange={(e) => set(key, e.target.value)} />
  );

  return (
    <fieldset className="trip">
      <legend>Hotels, transport and visa</legend>
      <div>{field('makkahHotel', 'Makkah hotel')}{field('makkahDistance', 'Distance from Haram')}{field('makkahSar', 'Makkah hotel SAR', 'number')}</div>
      <div>{field('madinahHotel', 'Madinah hotel')}{field('madinahDistance', 'Distance from Masjid Nabawi')}{field('madinahSar', 'Madinah hotel SAR', 'number')}</div>
      {trip.transport.map((leg, i) => (
        <div key={leg.route}>
          <span>{leg.route}</span>
          <select value={leg.vehicle} onChange={(e) => setLeg(i, 'vehicle', e.target.value)}>
            <option value="">No transport</option>
            {VEHICLES.map((v) => <option key={v}>{v}</option>)}
          </select>
          <input type="number" min="0" placeholder="SAR" value={leg.sar ?? ''} onChange={(e) => setLeg(i, 'sar', e.target.value)} />
        </div>
      ))}
      <div>{field('visaRate', 'Umrah visa rate SAR', 'number')}{field('persons', 'Persons', 'number')}{field('sarRate', '1 SAR in PKR', 'number')}</div>
      <b>{tripFooter(trip)}</b>
    </fieldset>
  );
}