// Print/export helpers. Printing renders a clean standalone document inside a
// hidden iframe and prints THAT — so the app layout never bleeds in and there
// are no blank pages (the old body-visibility trick left hidden nodes occupying
// full-page height). Good enough for archival output.

const BASE_CSS = `
* { box-sizing: border-box; }
@page { margin: 12mm; }
body { font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #000; margin: 0; }
h1 { font-size: 18px; margin: 0 0 2px; }
h2 { font-size: 15px; margin: 0; text-align: center; }
.muted { color: #555; font-size: 12px; }
.center { text-align: center; }
.right { text-align: right; }
table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 10px; }
th, td { border: 1px solid #999; padding: 6px 8px; text-align: left; }
th { background: #eee; }
.totals { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 10px; font-size: 13px; }
.totals div { border: 1px solid #ccc; border-radius: 6px; padding: 6px 12px; }
.grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.grid.solo { grid-template-columns: 1fr; justify-items: center; }
.card { border: 1px solid #999; border-radius: 8px; padding: 10px; text-align: center; break-inside: avoid; }
.card .name { font-weight: 700; font-size: 13px; }
.card .nisn { color: #555; font-size: 11px; margin-bottom: 4px; }
.card svg { max-width: 100%; height: auto; }
.card img { display: block; margin: 4px auto; }
.card .barcode-val { font-family: ui-monospace, monospace; font-size: 10px; color: #555; margin-top: 3px; letter-spacing: 0.05em; }
.receipt { width: 280px; margin: 0 auto; font-family: ui-monospace, monospace; font-size: 12px; }
.receipt hr { border: none; border-top: 1px dashed #000; margin: 6px 0; }
.rc-row { display: flex; justify-content: space-between; gap: 12px; }
`;

export function escapeHtml(v: unknown): string {
  return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function printHtml(bodyHtml: string, title = "") {
  const iframe = document.createElement("iframe");
  iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow!.document;
  doc.open();
  doc.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${BASE_CSS}</style></head><body>${bodyHtml}</body></html>`);
  doc.close();
  const go = () => {
    iframe.contentWindow!.focus();
    iframe.contentWindow!.print();
    setTimeout(() => iframe.remove(), 500);
  };
  // let the iframe lay out (and any inline SVG paint) before printing
  setTimeout(go, 100);
}

// CSV with a UTF-8 BOM so Excel opens Indonesian characters correctly.
export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
