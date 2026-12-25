// Run one announcement through several languages and report the outcome.

// Sequential on purpose, to stay inside API rate limits.
export async function runAll({ codes, check, onProgress = () => {} }) {
  let rows = [];
  for (const [index, code] of codes.entries()) {
    onProgress(code, index + 1, codes.length);
    try {
      rows = [...rows, { code, result: await check(code) }];
    } catch (error) {
      console.error(code, error.message);
      rows = [...rows, { code, error: error.message }];
      if (error.fatal) break;
    }
  }
  return rows;
}

function cell(value) {
  // A leading =, +, - or @ would be run as a formula by spreadsheet apps.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function toCsv(rows, announcement) {
  const header = ['language', 'verdict', 'details', 'announcement'];
  const body = rows.map(({ language, result, error }) => {
    if (error) return [language, 'NOT CHECKED', error, announcement];
    const { pass, reasons } = result.verdict;
    const details = result.firstReasons ? 'Passed after numbers were written as words' : reasons.join('; ');
    return [language, pass ? 'PASS' : 'HOLD', details, announcement];
  });
  return [header, ...body].map(row => row.map(cell).join(',')).join('\r\n');
}
