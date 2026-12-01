/** Which tab a URL hash names. No DOM code, so it is tested in Node. */

export const TABS = ['scan', 'history', 'identify', 'guide'];

/** "#History", "#guide?x=1" and "#/guide" all work. Anything unknown opens Scan. */
export function tabFromHash(hash) {
  const name = String(hash).replace(/^#\/?/, '').split(/[?&/]/)[0].trim().toLowerCase();
  return TABS.includes(name) ? name : 'scan';
}

/** "#guide/twill" names the Guide card to show: "twill". Empty when the hash names no card. */
export function weaveFromHash(hash) {
  const [tab, id] = String(hash).replace(/^#\/?/, '').split(/[?&/]/);
  return tab.trim().toLowerCase() === 'guide' && id ? id.trim().toLowerCase() : '';
}
