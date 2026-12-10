/*
 * Writes free marketing ideas from the company profile, using the templates in
 * strings.ts. Template-based on purpose: it is instant, free and predictable. A
 * server-side writing model could replace generateHookIdeas() later without any
 * screen changing, as long as it returns the same three kinds.
 */
import type { Company, EventItem, HookIdea, NewsItem } from '../backend/types.ts';
import type { DashboardStrings } from '../strings.ts';

/** First sentence of a free-text field, trimmed, without its final full stop. */
export function firstSentence(text: string | null | undefined, max = 180): string | null {
  const clean = (text ?? '').replace(/\s+/g, ' ').trim();
  if (!clean) return null;
  const match = clean.match(/^.+?[.!?](?=\s|$)/);
  let sentence = (match ? match[0] : clean).replace(/[.!?]+$/, '');
  if ([...sentence].length > max) sentence = `${[...sentence].slice(0, max - 1).join('').replace(/\s+\S*$/, '')}…`;
  return sentence;
}

function companyBits(company: Company, t: DashboardStrings) {
  const name = company.name?.trim() || 'our company';
  const description = firstSentence(company.description) ?? '';
  const intro = description ? `${t.ideas.intro(name, description)}.` : '';
  return { name, intro, problem: firstSentence(company.biggest_problem, 200) };
}

export function generateHookIdeas(story: NewsItem, company: Company, t: DashboardStrings): HookIdea[] {
  const { name, intro, problem } = companyBits(company, t);
  return [
    { kind: 'social_post', text: t.ideas.socialPost({ angle: t.ideas.angles[story.topic], intro, problem }) },
    { kind: 'short_video', text: t.ideas.shortVideo({ hook: t.ideas.videoHooks[story.topic], show: t.ideas.videoShows[story.topic], company: name }) },
    { kind: 'outreach', text: t.ideas.outreach({ topic: t.hooks.topics[story.topic], summary: story.summary, problem, intro, company: name }) },
  ];
}

export interface PrepChecklist {
  bring: string[];
  pitch: string;
  words: number;
  seconds: number;
  question: string;
}

/** About 2.5 spoken words per second. */
export const speakingSeconds = (words: number) => Math.max(5, Math.round(words / 2.5 / 5) * 5);

export function prepChecklist(event: EventItem, company: Company, t: DashboardStrings): PrepChecklist {
  const { name, intro, problem } = companyBits(company, t);
  const pitch = t.events.pitch({ company: name, intro, problem, closing: t.events.pitchClosing[event.format] });
  const words = pitch.split(/\s+/).filter(Boolean).length;
  return {
    bring: t.events.bringByFormat[event.format],
    pitch,
    words,
    seconds: speakingSeconds(words),
    question: t.events.questionByFormat[event.format],
  };
}
