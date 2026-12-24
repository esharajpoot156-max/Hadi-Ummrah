import { useState } from 'react';
import { ChartNoAxesColumn, TrendingUp, TrendingDown } from 'lucide-react';

const short = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const dayKey = (d) => d.toLocaleDateString('en-CA'); // yyyy-mm-dd
const label = (key) => new Date(key + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

// Balance at the end of each of the last 30 days
function samples({ credits, debits }) {
  const moves = [
    ...credits.map((c) => [c.date.slice(0, 10), c.amount]),
    ...debits.map((d) => [d.date.slice(0, 10), -d.amount]),
  ];
  const latest = moves.reduce((max, [day]) => (day > max ? day : max), dayKey(new Date()));
  const end = new Date(latest + 'T00:00');

  return Array.from({ length: 30 }, (_, n) => {
    const day = dayKey(new Date(end.getFullYear(), end.getMonth(), end.getDate() - 29 + n));
    return { day, value: moves.filter(([d]) => d <= day).reduce((sum, [, amount]) => sum + amount, 0) };
  });
}

export default function BalanceChart({ accounts }) {
  const data = samples(accounts);
  const [picked, setPicked] = useState(null);
  const last = data.length - 1;
  const i = picked ?? last;
  const now = data[i].value;
  const before = data[Math.max(i - 1, 0)].value;
  const change = now - before;
  const percent = before ? `${((change / Math.abs(before)) * 100).toFixed(1)}%` : `PKR ${short.format(Math.abs(change))}`;

  const low = Math.min(0, ...data.map((s) => s.value));
  const high = Math.max(1, ...data.map((s) => s.value)) * 1.15;
  const x = (n) => (n / last) * 100;
  const y = (v) => 100 - ((v - low) / (high - low)) * 100;

  // Smooth curve from one day to the next
  const curve = data.slice(1).reduce((path, s, n) => {
    const mid = (x(n) + x(n + 1)) / 2;
    return `${path} C${mid},${y(data[n].value)} ${mid},${y(s.value)} ${x(n + 1)},${y(s.value)}`;
  }, `M0,${y(data[0].value)}`);

  function scrub(e) {
    const box = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(Math.max((e.clientX - box.left) / box.width, 0), 1);
    setPicked(Math.round(ratio * last));
  }

  function keys(e) {
    if (e.key === 'ArrowLeft') setPicked(Math.max(i - 1, 0));
    if (e.key === 'ArrowRight') setPicked(Math.min(i + 1, last));
  }

  return (
    <div className="card wide ribbon">
      <div className="ribbon-head">
        <span><ChartNoAxesColumn size={15} /> Total balance</span>
        <b className={change < 0 ? 'delta down' : 'delta'}>
          {change < 0 ? <TrendingDown size={13} /> : <TrendingUp size={13} />} {change < 0 ? '-' : '+'}{percent}
        </b>
      </div>
      <strong>{now.toLocaleString()} <small>PKR</small></strong>

      <div className="ribbon-body">
        <div className="plot" tabIndex={0} role="slider" aria-label="Balance history"
          aria-valuemin={0} aria-valuemax={last} aria-valuenow={i} aria-valuetext={`${label(data[i].day)}: PKR ${now}`}
          onPointerMove={scrub} onPointerDown={scrub} onPointerLeave={() => setPicked(null)} onKeyDown={keys}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#f97316" stopOpacity="0.4" />
                <stop offset="1" stopColor="#f97316" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0, 50, 100].map((g) => <line key={g} x1="0" x2="100" y1={g} y2={g} />)}
            <path className="area" d={`${curve} L100,100 L0,100 Z`} />
            <path className="line" d={curve} />
          </svg>
          <span className="guide" style={{ left: x(i) + '%' }} />
          <span className="point" style={{ left: x(i) + '%', top: y(now) + '%' }} />
        </div>
        <div className="scale">
          {[high, (high + low) / 2, low].map((v, n) => <span key={n}>{short.format(v)}</span>)}
        </div>
      </div>

      <div className="times">
        <span>{label(data[0].day)}</span>
        <span>{label(data[15].day)}</span>
        <b style={{ left: `clamp(28px, ${x(i)}%, calc(100% - 28px))` }}>{label(data[i].day)}</b>
      </div>
    </div>
  );
}