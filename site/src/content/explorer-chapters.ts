import { defaultSkills } from './default-skills';
import type { SiteContent, StudioSkill } from './site-content';

const previousMusicText = 'From playing and singing to learning choreography, music and dance give me two ways to explore the same rhythm.';
const musicDance = {
  slug: 'music-dance',
  title: 'Rhythm & Resonance',
  label: 'SOUND, RHYTHM & MOVEMENT',
  text: 'Art is where discipline meets raw emotion. Whether commanding an instrument, shaping a vocal line, or mastering intricate choreography, I channel melody and movement to turn fleeting beats into vivid, living expression.',
  tags: 'MUSIC / VOCALS / DANCE / CHOREOGRAPHY',
};

const previousGamesTexts = new Set([
  'I wander beyond the edge of the map, drawn by unfamiliar worlds and the lives I can briefly inhabit. Every choice takes me somewhere I could never reach in my own world.',
  'A place for the games I play and the moments I want to remember.',
  'Beyond the familiar contours of everyday life, I lose myself in worlds that invite me to become someone else. I follow a trail past the edge of the map, piece together the history of a place from what its people leave behind, and make choices whose consequences I can only discover by living through them. Each world asks something different of me: the patience to find my way, the nerve to act before I am ready, or simply the curiosity to open one more door. Long after I leave, I still remember the places I wandered through and the lives I briefly got to live.',
]);
const games: StudioSkill = {
  slug: 'games',
  title: 'Digital Realms',
  label: 'STRATEGY, IMMERSION & ADVENTURE',
  text: 'Beyond the physical world lie boundless arenas of imagination and strategy. From unraveling gripping narratives to outmaneuvering rivals in high-stakes matches, I dive into interactive worlds to forge unforgettable journeys and sharpen my tactical edge.',
  tags: 'STORYTELLING / STRATEGY / COMPETITIVE PLAY',
  photos: [],
};

// Older content lives in a single saved document. Adapt it on read and let
// the next normal studio save persist the new layout with revision checking.
export function updateExplorerChapters(content: SiteContent): SiteContent {
  const revised = content.skills.map(chapter => {
    if (chapter.slug === musicDance.slug && chapter.text === previousMusicText) {
      return { ...chapter, text: musicDance.text, title: chapter.title === 'Music & Dance' ? musicDance.title : chapter.title };
    }
    if (chapter.slug === games.slug && previousGamesTexts.has(chapter.text)) {
      return {
        ...chapter,
        text: games.text,
        title: chapter.title === 'Games' ? games.title : chapter.title,
        label: chapter.label === 'WORLDS I PLAY IN' ? games.label : chapter.label,
        tags: chapter.tags || games.tags,
      };
    }
    return chapter;
  });
  content = { ...content, skills: revised };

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
