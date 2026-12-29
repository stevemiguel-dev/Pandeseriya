// The only file that talks to Supabase. The game keeps saving locally; this syncs that save.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

const SAVE = 'pandeserya-save-v2', LINK = 'pandeserya-cloud', BACKUP = 'pandeserya-backup';
let db, user, link, sent, busy, problem = '';
const parse = t => { try { return JSON.parse(t); } catch { return null; } };
const blank = s => !s || (!s.served && !s.xp && !s.stage);

export async function startCloud(client) {
  try {
    if (!client) {
      if (!SUPABASE_URL) return;
      const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm');
      client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { global: { fetch: (u, o) => fetch(u, { ...o, signal: AbortSignal.timeout(8000) }) } });
    }
    db = client;
    user = (await db.auth.getSession()).data.session?.user;
    if (!user) {
      const { data, error } = await db.auth.signInAnonymously();
      if (error) throw error;
      user = data.user;
    }
    const { data, error } = await db.rpc('load_game');
    if (error) throw error;
    const raw = localStorage.getItem(SAVE), local = parse(raw), old = parse(localStorage.getItem(LINK));
    const mine = old?.player === data.player, other = old && !mine;
    let useCloud = false;
    if (data.save) {
      if (blank(local) && !(mine && local)) useCloud = true;
      else if (mine) useCloud = old.revision !== data.revision;
      else useCloud = other || !confirm('This account already has a cloud bakery.\n\nOK: load the cloud bakery.\nCancel: replace it with the bakery in this browser.');
    }
    // Always keep a copy before anything gets replaced or uploaded for the first time.
    if (raw && (useCloud || !mine)) localStorage.setItem(BACKUP, raw);
    if (useCloud) localStorage.setItem(SAVE, JSON.stringify(data.save));
    link = { player: data.player, revision: data.revision };
    localStorage.setItem(LINK, JSON.stringify(link));
    sent = useCloud ? localStorage.getItem(SAVE) : null;
  } catch (e) {
    console.warn('Cloud save unavailable', e);
    problem = 'Cloud save is unavailable right now. Playing from this browser; refresh to retry.';
  }
}

export async function push() {
  if (!link || busy || problem) return;
  const raw = localStorage.getItem(SAVE), s = parse(raw);
  if (!s || raw === sent) return;
  busy = true;
  try {
    const { data, error } = await db.rpc('save_game', { s, expected: link.revision });
    if (!error) {
      link.revision = data; sent = raw;
      localStorage.setItem(LINK, JSON.stringify(link));
    } else if (error.message.includes('save_conflict')) {
      problem = 'This bakery was saved somewhere else. Refresh to load it.';
      alert(problem);
    } else console.warn('Cloud save failed, will retry', error);
  } catch (e) { console.warn('Cloud save failed, will retry', e); }
  busy = false;
}

// Set when Google said this account already belongs to another player.
const taken = !!globalThis.location?.href.includes('identity_already_exists');

export const account = {
  get enabled() { return !!user?.is_anonymous; },
  get label() { return taken ? 'Load my Google bakery' : 'Sign in with Google'; },
  get status() {
    if (problem) return problem;
    if (!user) return 'Your bakery saves automatically in this browser.';
    return user.is_anonymous ? 'Playing as a guest. Link Google to keep your bakery.' : 'Your bakery saves to your Google account.';
  },
  async toggle() {
    await push();
    const req = { provider: 'google', options: { redirectTo: location.origin + location.pathname } };
    // linking keeps the same player; signing in switches to the Google account's player
    const { error } = await (taken ? db.auth.signInWithOAuth(req) : db.auth.linkIdentity(req));
    if (error) alert(error.message);
  },
};
setInterval(push, 15000);
