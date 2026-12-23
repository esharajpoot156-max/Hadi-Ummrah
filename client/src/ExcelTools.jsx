import * as XLSX from 'xlsx';

const last10 = (v) => String(v || '').replace(/\D/g, '').slice(-10);
export const findByPhone = (list, phone) => {
  const found = list.find((x) => last10(x.phone) === last10(phone));
  if (!found) throw new Error(`No record with phone ${phone}`);
  return found._id;
};

// Export rows to Excel; import calls onRow for every line of the sheet
export default function ExcelTools({ name, columns, rows, onRow, onDone }) {
  function download(data, file) {
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(data, { header: columns }), 'Sheet1');
    XLSX.writeFile(book, `${file}.xlsx`);
  }

  async function upload(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return alert('File must be smaller than 2 MB');
    const book = XLSX.read(await file.arrayBuffer(), { cellDates: true });
    const lines = XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]], { raw: false, dateNF: 'yyyy-mm-dd', defval: '' });
    if (lines.length > 500) return alert('Import at most 500 rows at a time');
    if (!window.confirm(`Import ${lines.length} rows?`)) return;

    const failed = [];
    for (const [i, line] of lines.entries()) {
      try {
        await onRow(line);
      } catch (err) {
        failed.push(`Row ${i + 2}: ${err.message}`);
      }
    }
    alert(`${lines.length - failed.length} imported, ${failed.length} failed\n${failed.slice(0, 10).join('\n')}`);
    onDone();
  }

  return (
    <div className="tools">
      <button type="button" onClick={() => download(rows, name)}>Export Excel</button>
      <button type="button" onClick={() => download([], `${name}-format`)}>Sample sheet</button>
      <label className="file">Import Excel<input type="file" accept=".xlsx,.xls,.csv" onChange={upload} hidden /></label>
    </div>
  );
}