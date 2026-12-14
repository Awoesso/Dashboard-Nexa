/**
 * Export CSV côté client, à partir des lignes déjà chargées.
 * Séparateur « ; » et BOM UTF-8 : le fichier s'ouvre correctement dans Excel FR.
 */

const escapeCell = (value: string | number | null | undefined): string => {
  const text = value === null || value === undefined ? "" : String(value);
  return /[";\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const toCsv = (rows: (string | number | null | undefined)[][]): string =>
  rows.map((row) => row.map(escapeCell).join(";")).join("\r\n");

export const downloadCsv = (
  filename: string,
  rows: (string | number | null | undefined)[][],
): void => {
  const blob = new Blob([`\uFEFF${toCsv(rows)}`], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
