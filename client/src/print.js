// Opens a clean page and shows the print dialog (also "Save as PDF")
const safe = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');

export const showDate = (d) => (d ? new Date(d).toLocaleDateString('en-PK') : '-');

export function printPage(title, headers, rows, footer = '') {
  const win = window.open('', '_blank');
  if (!win) return alert('Please allow pop-ups to print');

  const head = headers.map((h) => `<th>${safe(h)}</th>`).join('');
  const body = rows.map((r) => `<tr>${r.map((c) => `<td>${safe(c)}</td>`).join('')}</tr>`).join('');

  win.document.write(`<title>${safe(title)}</title>
    <style>body{font-family:sans-serif;padding:24px} .top{display:flex;gap:12px;align-items:center}
    img{width:64px} table{width:100%;border-collapse:collapse;margin-top:16px}
    th,td{border:1px solid #ccc;padding:8px;text-align:left;font-size:13px} th{background:#0f2747;color:#fff} body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
    h2{margin:0;color:#0f2747} h3{text-align:center} .sign{display:flex;justify-content:space-between;margin-top:70px}
    .sign span{border-top:1px solid #333;width:220px;text-align:center;font-size:12px}</style>
    <div class="top"><img src="${location.origin}/logo.jpg"><div><h2>Hadi Umrah Group</h2><small>Hajj &amp; Umrah Services</small></div></div><hr>
    <h3>${safe(title)}</h3>
    <table><tr>${head}</tr>${body}</table>
    <p><b>${safe(footer)}</b></p>
    <div class="sign"><span>Customer</span><span>Authorised signature</span></div>`);
  win.document.close();
  win.onload = () => win.print();
}