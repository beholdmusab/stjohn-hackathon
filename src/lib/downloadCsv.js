export function downloadCsv(rows, columns, filename) {
  if (typeof window === "undefined" || !Array.isArray(rows) || rows.length === 0) return;
  const escape = (value) => {
    let text = value == null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
    return '"' + text.replace(/"/g, '""') + '"';
  };
  const lines = [
    columns.map((column) => escape(column.label)),
    ...rows.map((row) => columns.map((column) => escape(row[column.key]))),
  ];
  const csv = "\uFEFF" + lines.map((line) => line.join(",")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
