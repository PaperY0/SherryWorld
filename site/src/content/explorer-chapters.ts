import { defaultSkills } from './default-skills';
import type { SiteContent, StudioSkill } from './site-content';

const musicDance = {
  slug: 'music-dance',
  title: 'Music & Dance',
  label: 'SOUND, RHYTHM & MOVEMENT',
  text: 'From playing and singing to learning choreography, music and dance give me two ways to explore the same rhythm.',
  tags: 'MUSIC / VOCALS / DANCE / CHOREOGRAPHY',
};

const previousGamesTexts = new Set([
  'A place for the games I play and the moments I want to remember.',
  'Beyond the familiar contours of everyday life, I lose myself in worlds that invite me to become someone else. I follow a trail past the edge of the map, piece together the history of a place from what its people leave behind, and make choices whose consequences I can only discover by living through them. Each world asks something different of me: the patience to find my way, the nerve to act before I am ready, or simply the curiosity to open one more door. Long after I leave, I still remember the places I wandered through and the lives I briefly got to live.',
]);
const games: StudioSkill = {
  slug: 'games',
  title: 'Games',
  label: 'WORLDS I PLAY IN',
  text: 'I wander beyond the edge of the map, drawn by unfamiliar worlds and the lives I can briefly inhabit. Every choice takes me somewhere I could never reach in my own world.',
  tags: '',
  photos: [],
};

// Older content lives in a single saved document. Adapt it on read and let
// the next normal studio save persist the new layout with revision checking.
export function updateExplorerChapters(content: SiteContent): SiteContent {
  const savedGames = content.skills.find(chapter => chapter.slug === games.slug);
  if (savedGames && previousGamesTexts.has(savedGames.text)) {
    content = {
      ...content,
      skills: content.skills.map(chapter =>
        chapter === savedGames ? { ...chapter, text: games.text } : chapter),
    };
  }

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
