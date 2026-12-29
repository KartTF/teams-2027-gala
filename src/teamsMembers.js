// Live member names from Microsoft Teams (Microsoft Graph, on behalf of the signed-in user).
// Names are held in memory only: nothing is written to storage or sent anywhere else.
const GRAPH = 'https://graph.microsoft.com/v1.0';
const GUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const MAX_MEMBERS = 650; // Graph limit for one presence request

const PRESENCE = {
  Available: { rank: 0, label: 'Available' },
  AvailableIdle: { rank: 0, label: 'Available' },
  Busy: { rank: 1, label: 'Busy' },
  BusyIdle: { rank: 1, label: 'Busy' },
  DoNotDisturb: { rank: 1, label: 'Do not disturb' },
  Away: { rank: 2, label: 'Away' },
  BeRightBack: { rank: 2, label: 'Be right back' },
};
const OFFLINE = { rank: 3, label: '' };

const guid = (v) => (typeof v === 'string' && GUID.test(v.trim()) ? v.trim() : '');

export async function loadTeamsConfig() {
  try {
    const res = await fetch(`./teams-config.json?t=${Date.now()}`, { cache: 'no-store' });
    const raw = res.ok ? await res.json() : {};
    return {
      clientId: guid(raw.clientId),
      tenantId: guid(raw.tenantId),
      defaultTeamId: guid(raw.defaultTeamId),
      showPresence: raw.showPresence !== false,
    };
  } catch {
    return { clientId: '', tenantId: '', defaultTeamId: '', showPresence: false };
  }
}

/** Channel tab -> that team. Chat or meeting tab -> that chat. Personal app -> defaultTeamId. */
export function pickRosterSource(ctx, config) {
  if (ctx.teamId) return { path: `/teams/${encodeURIComponent(ctx.teamId)}/members`, scope: 'TeamMember.Read.All' };
  if (ctx.chatId) return { path: `/chats/${encodeURIComponent(ctx.chatId)}/members`, scope: 'Chat.ReadBasic' };
  if (config.defaultTeamId) return { path: `/teams/${config.defaultTeamId}/members`, scope: 'TeamMember.Read.All' };
  return null;
}

async function createTokenProvider(ctx, config) {
  const { createNestablePublicClientApplication, InteractionRequiredAuthError } = await import('@azure/msal-browser');
  const pca = await createNestablePublicClientApplication({
    auth: {
      clientId: config.clientId,
      authority: `https://login.microsoftonline.com/${config.tenantId}`,
    },
  });
  return async (scopes, { interactive = false } = {}) => {
    const request = { scopes, loginHint: ctx.loginHint || undefined };
    const account = pca.getActiveAccount();
    if (account) request.account = account;
    let result;
    try {
      result = account ? await pca.acquireTokenSilent(request) : await pca.ssoSilent(request);
    } catch (err) {
      if (!interactive || !(err instanceof InteractionRequiredAuthError)) throw err;
      result = await pca.acquireTokenPopup(request);
    }
    if (result.account) pca.setActiveAccount(result.account);
    return result.accessToken;
  };
}

async function graph(token, url, init = {}) {
  const res = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  });
  if (!res.ok) throw new Error(`Microsoft Graph returned ${res.status}`);
  return res.json();
}

export async function fetchMembers({ source, ctx, config, getToken, interactive = false }) {
  const token = await getToken([source.scope], { interactive });
  const byId = new Map();
  let url = `${GRAPH}${source.path}`;
  while (url && byId.size < MAX_MEMBERS) {
    const page = await graph(token, url);
    for (const m of page.value || []) {
      const name = (m.displayName || '').replace(/\s+/g, ' ').trim();
      // The signed-in user already has their own avatar
      if (!name || !m.userId || m.userId === ctx.userId || byId.size >= MAX_MEMBERS) continue;
      byId.set(m.userId, { id: m.userId, name, status: '', rank: OFFLINE.rank });
    }
    const next = page['@odata.nextLink'];
    url = next?.startsWith(`${GRAPH}/`) ? next : null;
  }

  if (config.showPresence && byId.size) {
    try {
      const pToken = await getToken(['Presence.Read.All'], { interactive });
      const data = await graph(pToken, `${GRAPH}/communications/getPresencesByUserId`, {
        method: 'POST',
        body: JSON.stringify({ ids: [...byId.keys()] }),
      });
      for (const p of data.value || []) {
        const member = byId.get(p.id);
        const info = PRESENCE[p.availability] || OFFLINE;
        if (member) Object.assign(member, { status: info.label, rank: info.rank });
      }
    } catch (err) {
      // Names still work if presence was not approved
      console.warn('Teams presence unavailable:', err.message);
    }
  }

  return [...byId.values()].sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));
}

/** People who are online come first; anyone who does not fit takes a turn on the next refresh. */
export function pickVisible(members, slots, turn) {
  if (members.length <= slots) return members;
  const online = members.filter((m) => m.rank < OFFLINE.rank);
  const pool = online.length >= slots ? online : members;
  const fixed = pool === members ? online : [];
  const rest = pool.slice(fixed.length);
  const free = slots - fixed.length;
  const start = (turn * free) % rest.length;
  return [...fixed, ...Array.from({ length: Math.min(free, rest.length) }, (_, i) => rest[(start + i) % rest.length])];
}

/**
 * Loads the roster now and then once a minute while the tab is visible.
 * Returns 'live', 'empty', 'not-configured', 'no-roster' or 'failed'.
 */
export async function startLiveMembers(ctx, { slots, onMembers }) {
  const config = await loadTeamsConfig();
  if (!config.clientId || !config.tenantId) return 'not-configured';
  const source = pickRosterSource(ctx, config);
  if (!source) return 'no-roster';

  let turn = 0;
  let getToken;
  const refresh = async (interactive) => {
    const members = await fetchMembers({ source, ctx, config, getToken, interactive });
    if (members.length) onMembers(pickVisible(members, slots, turn++), members.length);
    return members.length;
  };

  try {
    getToken = await createTokenProvider(ctx, config);
    const count = await refresh(true);
    window.setInterval(() => {
      if (!document.hidden) refresh(false).catch((err) => console.warn('Teams member refresh failed:', err.message));
    }, 60000);
    return count ? 'live' : 'empty';
  } catch (err) {
    console.warn('Teams members unavailable:', err.message);
    return 'failed';
  }
}
