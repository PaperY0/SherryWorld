import { defaultSkills } from './default-skills';
import type { SiteContent, StudioSkill } from './site-content';

const musicDance = {
  slug: 'music-dance',
  title: 'Music & Dance',
  label: 'SOUND, RHYTHM & MOVEMENT',
  text: 'From playing and singing to learning choreography, music and dance give me two ways to explore the same rhythm.',
  tags: 'MUSIC / VOCALS / DANCE / CHOREOGRAPHY',
};

const games: StudioSkill = {
  slug: 'games',
  title: 'Games',
  label: 'WORLDS I PLAY IN',
  text: 'A place for the games I play and the moments I want to remember.',
  tags: '',
  photos: [],
};

// Older content lives in a single saved document. Adapt it on read and let
// the next normal studio save persist the new layout with revision checking.
export function updateExplorerChapters(content: SiteContent): SiteContent {
  const legacy = content.skills.filter(({ slug }) => slug === 'sonic-resonance' || slug === 'kinetic-artistry');
  if (!legacy.length) return content;

  const existing = content.skills.find(({ slug }) => slug === musicDance.slug);
  const customText = legacy
    .filter(chapter => chapter.text !== defaultSkills.find(({ slug }) => slug === chapter.slug)?.text)
    .map(chapter => chapter.text);
  const merged = {
    ...musicDance,
    ...existing,
    text: [existing?.text, ...customText].filter(Boolean).join('\n\n') || musicDance.text,
    tags: [...new Set([existing?.tags ?? musicDance.tags, ...legacy
      .filter(chapter => chapter.tags !== defaultSkills.find(({ slug }) => slug === chapter.slug)?.tags)
      .map(chapter => chapter.tags)].flatMap(tags => tags.split(/\s*\/\s*/)).filter(Boolean))].join(' / '),
    photos: [...existing?.photos ?? [], ...legacy.flatMap(chapter => chapter.photos)],
  };

  const skills: StudioSkill[] = [];
  for (const chapter of content.skills) {
    if (chapter === (existing ?? legacy[0])) skills.push(merged);
    else if (!legacy.includes(chapter) && chapter.slug !== games.slug) skills.push(chapter);
  }
  skills.push(content.skills.find(({ slug }) => slug === games.slug) ?? games);
  return { ...content, skills };
}
