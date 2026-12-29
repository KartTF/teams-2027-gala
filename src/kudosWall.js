function clean(str, max) {
  if (typeof str !== 'string') return '';
  return str.replace(/\s+/g, ' ').trim().slice(0, max);
}

/** The stage shows one board: the leadership message. */
export function buildKudosWallItems(leadership) {
  return [
    {
      id: 'featured-leadership',
      author: clean(leadership?.leader, 36) || 'Executive Leadership',
      role: clean(leadership?.role, 36) || 'Leadership Team',
      company: clean(leadership?.company, 36) || 'Your Company',
      text: clean(leadership?.msg, 240),
      isFeatured: true,
    },
  ];
}
