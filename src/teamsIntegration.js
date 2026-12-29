import * as microsoftTeams from '@microsoft/teams-js';

export const DEFAULT_LEADERSHIP_MESSAGE = {
  company: 'Technofocus',
  leader: 'Executive Leadership',
  role: 'Leadership Team',
  msg: 'Thank you for an extraordinary year of innovation, teamwork, and resilience. Here is to bold milestones and shared success in 2027!',
  view: 'stage',
};

function clean(value, max) {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, max);
}

/** Accepts one name per line, or a pasted list split by ; or , with an optional " - Role". */
export function parseTeamNames(text) {
  const seen = new Set();
  const team = [];
  for (const entry of String(text || '').split(/[\n;,]+/)) {
    const [rawName, ...rest] = entry.replace(/<[^>]*>/g, '').split(/\s+[-–—]\s+/);
    const name = clean(rawName, 22);
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    team.push({ name, role: clean(rest.join(' '), 24) });
    if (team.length === 60) break;
  }
  return team;
}

export const formatTeamNames = (team = []) => team.map((m) => (m.role ? `${m.name} - ${m.role}` : m.name)).join('\n');

export function readLeadershipFromUrl(search = window.location.search, hash = window.location.hash) {
  const params = new URLSearchParams(search);
  const rawCompany = clean(params.get('company'), 40);
  const rawLeader = clean(params.get('leader'), 40);
  const rawRole = clean(params.get('role'), 40);
  const rawMsg = clean(params.get('msg'), 240);
  const rawView = clean(params.get('view'), 20).toLowerCase();
  const isConfigure = params.get('configure') === '1';
  const isPreview = params.get('preview') === '1';

  return {
    company: rawCompany || DEFAULT_LEADERSHIP_MESSAGE.company,
    leader: rawLeader || DEFAULT_LEADERSHIP_MESSAGE.leader,
    role: rawRole || DEFAULT_LEADERSHIP_MESSAGE.role,
    team: parseTeamNames(new URLSearchParams(hash.replace(/^#/, '')).get('team')),
    msg: rawMsg || DEFAULT_LEADERSHIP_MESSAGE.msg,
    view: ['theater', 'kudos', 'avatar', 'stage'].includes(rawView) ? rawView : 'stage',
    isConfigure,
    isPreview,
    hasCustomCompany: Boolean(rawCompany),
    hasCustomLeader: Boolean(rawLeader),
    hasCustomRole: Boolean(rawRole),
    hasCustomMsg: Boolean(rawMsg),
  };
}

export function buildTeamsShareUrl({ company, leader, role, msg, view, team }, baseHref = window.location.href) {
  const url = new URL(baseHref);
  url.search = '';
  url.hash = '';

  const c = clean(company, 40);
  const l = clean(leader, 40);
  const r = clean(role, 40);
  const m = clean(msg, 240);
  const v = clean(view, 20).toLowerCase();

  if (c) url.searchParams.set('company', c);
  if (l) url.searchParams.set('leader', l);
  if (r) url.searchParams.set('role', r);
  if (m) url.searchParams.set('msg', m);
  if (v && v !== 'stage') url.searchParams.set('view', v);
  // Names go after the # so browsers never send them to the web host
  if (team?.length) url.hash = new URLSearchParams({ team: formatTeamNames(team) }).toString();

  return url.toString();
}

export function buildTeamsDeepShareHref(details, shareUrl) {
  const company = clean(details.company, 40) || DEFAULT_LEADERSHIP_MESSAGE.company;
  const leader = clean(details.leader, 40) || DEFAULT_LEADERSHIP_MESSAGE.leader;
  const msg = clean(details.msg, 240) || DEFAULT_LEADERSHIP_MESSAGE.msg;
  const msgText = `Happy New Year 2027 from ${company}! "${msg}" — ${leader}. Step inside our interactive 3D atrium!`;
  return `https://teams.microsoft.com/share?href=${encodeURIComponent(shareUrl)}&msgText=${encodeURIComponent(msgText)}`;
}

export function buildAdaptiveCardJson(details, shareUrl) {
  const company = clean(details.company, 40) || DEFAULT_LEADERSHIP_MESSAGE.company;
  const leader = clean(details.leader, 40) || DEFAULT_LEADERSHIP_MESSAGE.leader;
  const role = clean(details.role, 40) || DEFAULT_LEADERSHIP_MESSAGE.role;
  const msg = clean(details.msg, 240) || DEFAULT_LEADERSHIP_MESSAGE.msg;
  const previewImageUrl = new URL('./og-preview.jpg', shareUrl).toString();
  const theaterUrl = buildTeamsShareUrl({ ...details, view: 'theater' }, shareUrl);

  const card = {
    type: 'message',
    attachments: [
      {
        contentType: 'application/vnd.microsoft.card.adaptive',
        content: {
          $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
          type: 'AdaptiveCard',
          version: '1.4',
          body: [
            {
              type: 'Image',
              url: previewImageUrl,
              size: 'Stretch',
              altText: `${company} New Year 2027 Virtual Atrium`,
            },
            {
              type: 'TextBlock',
              text: `${company.toUpperCase()} · NEW YEAR 2027`,
              weight: 'Bolder',
              size: 'Small',
              color: 'Accent',
              spacing: 'Medium',
            },
            {
              type: 'TextBlock',
              text: 'Step Into Our 2027 Virtual Atrium',
              weight: 'Bolder',
              size: 'Large',
              wrap: true,
              spacing: 'Small',
            },
            {
              type: 'TextBlock',
              text: `"${msg}"`,
              wrap: true,
              isSubtle: false,
              spacing: 'Small',
            },
            {
              type: 'TextBlock',
              text: `— ${leader}, ${role}`,
              weight: 'Bolder',
              size: 'Small',
              color: 'Light',
              spacing: 'Small',
            },
          ],
          actions: [
            {
              type: 'Action.OpenUrl',
              title: 'Enter 2027 Atrium',
              url: shareUrl,
            },
            {
              type: 'Action.OpenUrl',
              title: 'Watch 2027 Premiere',
              url: theaterUrl,
            },
          ],
        },
      },
    ],
  };

  return JSON.stringify(card, null, 2);
}

/**
 * Safely initializes the Microsoft Teams JS SDK.
 * Reads user name, team/channel name, theme, and frameContext (meetingStage/sidePanel/content).
 */
export async function initTeamsContext({ onThemeChange } = {}) {
  try {
    await microsoftTeams.app.initialize();
    const context = await microsoftTeams.app.getContext();

    if (typeof onThemeChange === 'function') {
      microsoftTeams.app.registerOnThemeChangeHandler((theme) => {
        onThemeChange(theme);
      });
    }

    const userName =
      context?.user?.displayName ||
      (context?.user?.userPrincipalName
        ? context.user.userPrincipalName.split('@')[0].replace(/[._-]+/g, ' ')
        : '');

    const frameContext = context?.page?.frameContext || 'content';

    return {
      inTeams: true,
      theme: context?.app?.theme || 'dark',
      frameContext,
      teamName: context?.team?.displayName || '',
      channelName: context?.channel?.displayName || '',
      teamId: context?.team?.groupId || '',
      chatId: context?.chat?.id || '',
      userId: context?.user?.id || '',
      loginHint: context?.user?.loginHint || context?.user?.userPrincipalName || '',
      userName: clean(userName, 24),
    };
  } catch {
    return {
      inTeams: false,
      theme: 'dark',
      frameContext: 'content',
      teamName: '',
      channelName: '',
      userName: '',
    };
  }
}

export function notifyTeamsReady() {
  try {
    microsoftTeams.app.notifyAppLoaded();
    microsoftTeams.app.notifySuccess();
  } catch {
    // Outside Microsoft Teams host; ignore safely
  }
}

/**
 * Registers the real Microsoft Teams Channel / Meeting Tab configuration handler (?configure=1).
 */
export function registerTeamsTabConfig(getConfigValues) {
  try {
    microsoftTeams.pages.config.setValidityState(true);
    microsoftTeams.pages.config.registerOnSaveHandler((saveEvent) => {
      const cfg = getConfigValues();
      const contentUrl = buildTeamsShareUrl({
        company: cfg.company,
        leader: cfg.leader,
        role: cfg.role,
        msg: cfg.msg,
        view: cfg.view,
        team: cfg.team,
      });

      microsoftTeams.pages.config
        .setConfig({
          entityId: `technofocus-2027-${Date.now()}`,
          contentUrl,
          websiteUrl: contentUrl,
          suggestedDisplayName: cfg.tabName || `${cfg.company || 'Technofocus'} 2027`,
        })
        .then(() => saveEvent.notifySuccess())
        .catch(() => saveEvent.notifyFailure('Could not save tab configuration.'));
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Attempts to share the current app URL straight to the active Teams Meeting Stage.
 */
export async function shareToMeetingStage(url) {
  try {
    if (microsoftTeams.meeting?.shareAppContentToStage) {
      await new Promise((resolve, reject) => {
        microsoftTeams.meeting.shareAppContentToStage((err, result) => {
          if (err) reject(err);
          else resolve(result);
        }, url);
      });
      return true;
    }
  } catch {
    return false;
  }
  return false;
}
