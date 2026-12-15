// The résumé's dates: how long each role and company ran, and the career bar. "Present" roles run to this month, so
// the page works these out again in the browser when the résumé opens (src/scripts/portfolio.js), as the old page did.
export type YM = [number, number];
export type Role = [string, YM, YM | null, string, string[]];
export interface CV { start: YM; cos: { name: string; c: string; roles: Role[] }[] }

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** a month as one number; null means this month */
export const mi = (d: YM | null, today = new Date()) => (d ? d[0] * 12 + d[1] - 1 : today.getFullYear() * 12 + today.getMonth());
export const ym = (d: YM | null) => (d ? MON[d[1] - 1] + " " + d[0] : "Present");
export function dur(n: number) {
  const y = Math.floor(n / 12), m = n % 12;
  return (y ? y + (y > 1 ? " yrs" : " yr") : "") + (y && m ? " " : "") + (m ? m + (m > 1 ? " mos" : " mo") : "");
}
export function span(r: Role) { const a = r[1][0], b = r[2] ? r[2][0] : "now"; return a === b ? String(a) : a + "–" + b; }

/** everything on the résumé that depends on today's date */
export function cvDates(cv: CV, today = new Date()) {
  const now = mi(null, today), t0 = mi(cv.start), total = now + 1 - t0;
  const roles = cv.cos.flatMap((co) => co.roles.map((r) => ({ co, r }))).sort((a, b) => mi(a.r[1]) - mi(b.r[1]));
  // the career bar: one stretch per role, then the year marks under it
  const bar = roles.map(({ r }) => {
    const a = mi(r[1]) - t0, b = (r[2] ? mi(r[2]) : now + 1) - t0;
    return `<i style="left:${(a / total * 100).toFixed(2)}%;width:${((b - a) / total * 100).toFixed(2)}%;--c:${r[3]}"></i>`;
  }).join("");
  let ticks = `<span>${cv.start[0]}</span>`;
  for (let y = cv.start[0] + 1; y * 12 <= now; y++) {
    const f = (y * 12 - t0) / total;
    if (f > 0.08 && f < 0.9) ticks += `<span${(y - cv.start[0]) % 2 ? ' class="alt"' : ""} style="left:${(f * 100).toFixed(2)}%">${y}</span>`;
  }
  ticks += '<span style="left:100%">Now</span>';
  // how long at each company
  const cos = cv.cos.map((co) => {
    const from = Math.min(...co.roles.map((r) => mi(r[1])));
    const to = co.roles.some((r) => !r[2]) ? now : Math.max(...co.roles.map((r) => mi(r[2])));
    return dur(to - from + 1);
  });
  return { years: Math.floor(total / 12), roles, bar, ticks, cos };
}
