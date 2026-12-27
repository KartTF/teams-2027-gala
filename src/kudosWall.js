const STORAGE_KEY = 'teams_2027_kudos_wall_v1';
const MAX_SAVED_KUDOS = 10;

export const STARTER_KUDOS = [
  {
    id: 'kudos-eng',
    author: 'Priya Sharma',
    role: 'Engineering',
    text: 'Huge thanks to the platform team for zero-downtime launches all year. Ready for 2027!',
    isStarter: true,
  },
  {
    id: 'kudos-design',
    author: 'Marcus Lee',
    role: 'Product Design',
    text: 'Grateful for every feedback huddle and creative sprint. Wishing everyone a bright 2027.',
    isStarter: true,
  },
  {
    id: 'kudos-prod',
    author: 'Sora Takahashi',
    role: 'Product',
    text: 'Here is to bold customer impact, sharper focus, and celebrating every win together.',
    isStarter: true,
  },
  {
    id: 'kudos-ops',
    author: 'Elena Morales',
    role: 'People & Ops',
    text: 'Thank you for keeping our remote culture warm, inclusive, and energised across time zones.',
    isStarter: true,
  },
  {
    id: 'kudos-sales',
    author: 'David Chen',
    role: 'Customer Success',
    text: 'Proud of what we delivered for our partners in 2026. Cheers to an even bigger 2027!',
    isStarter: true,
  },
];

function clean(str, max) {
  if (typeof str !== 'string') return '';
  return str.replace(/\s+/g, ' ').trim().slice(0, max);
}

export function loadSavedKudos() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((w) => w && typeof w.text === 'string' && w.text.trim())
      .map((w, idx) => ({
        id: typeof w.id === 'string' ? w.id : `kudos-saved-${idx}`,
        author: clean(w.author, 28) || 'Colleague',
        role: clean(w.role, 26) || 'Team Member',
        text: clean(w.text, 180),
        isUserWish: true,
      }))
      .slice(0, MAX_SAVED_KUDOS);
  } catch {
    return [];
  }
}

export function saveUserKudos({ author, role, text }) {
  const item = {
    id: `kudos-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    author: clean(author, 28) || 'Colleague',
    role: clean(role, 26) || 'Team Member',
    text: clean(text, 180),
    isUserWish: true,
  };
  if (!item.text) return null;

  const existing = loadSavedKudos();
  const next = [item, ...existing].slice(0, MAX_SAVED_KUDOS);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / privacy restrictions
  }
  return item;
}

export function buildKudosWallItems(leadership) {
  const featured = {
    id: 'featured-leadership',
    author: clean(leadership?.leader, 36) || 'Executive Leadership',
    role: clean(leadership?.role, 36) || 'Leadership Team',
    company: clean(leadership?.company, 36) || 'Your Company',
    text: clean(leadership?.msg, 240),
    isFeatured: true,
  };

  const saved = loadSavedKudos();
  return [featured, ...saved, ...STARTER_KUDOS].slice(0, 12);
}
