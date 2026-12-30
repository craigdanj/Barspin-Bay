// Where the saved game lives: the app around the page, or the browser's own storage.
const host = globalThis.BMXHost, KEY = 'barspin-bay';
export const native = globalThis.webkit?.messageHandlers?.bmx || (host && { postMessage: m => host.post(JSON.stringify(m)) });
export const post = m => { try { native?.postMessage(m); } catch { } };
export let MOVED = false; // true just after changing map: go straight to riding
const read = () => { try { const moved = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); MOVED = !!moved; return JSON.parse(moved || globalThis.BMX_SAVE || host?.load() || localStorage.getItem(KEY) || 'null'); } catch { return null; } };
export const SAVED = globalThis.document ? read() : null;
export function keep(save) { const s = JSON.stringify(save); try { localStorage.setItem(KEY, s); } catch { } post({ save: s }); return s; }
// Changing map starts the page again, so a phone only ever holds one map in memory.
export function move(save) { const s = keep(save); try { sessionStorage.setItem(KEY, s); } catch { } location.reload(); }
