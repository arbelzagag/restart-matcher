// פענוח CSV (RFC 4180): מרכאות, פסיקים ושורות חדשות בתוך שדה. מחזיר [{ line, row }].
export function parseCsv(text) {
  const src = text.replace(/^\uFEFF/, "");
  const rows = [];
  let field = "", row = [], quoted = false, line = 1, rowLine = 1;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else { if (c === "\n") line++; field += c; }
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field); rows.push({ line: rowLine, cells: row });
      field = ""; row = []; line++; rowLine = line;
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push({ line: rowLine, cells: row }); }

  const nonEmpty = rows.filter((r) => r.cells.some((c) => c.trim() !== ""));
  const [head, ...body] = nonEmpty;
  const headers = (head?.cells || []).map((h) => h.trim());
  return {
    headers,
    rows: body.map((r) => ({ line: r.line, row: Object.fromEntries(headers.map((h, i) => [h, r.cells[i] ?? ""])) })),
  };
}