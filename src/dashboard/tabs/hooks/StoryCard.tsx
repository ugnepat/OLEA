import { useId, useState } from 'react';
import { Bookmark, BookmarkCheck, Sparkles, WandSparkles } from 'lucide-react';
import type { DigestEntry, DigestReason, HookIdea } from '../../backend/types';
import { DataBadge, ExternalLink, MatchPill } from '../../components/ui';
import { generateHookIdeas } from '../../lib/ideas';
import { Button } from '../../shared';
import { useDashboard } from '../../state/DashboardContext';
import { HookIdeas } from './HookIdeas';
import type { useHooks } from './useHooks';

export function useReasonText() {
  const { t, industryLabel } = useDashboard();
  return (reason: DigestReason) => {
    switch (reason.kind) {
      case 'industry':
        return t.hooks.reason.industry(industryLabel(reason.industry));
      case 'keyword':
        return t.hooks.reason.keyword(reason.keyword);
      case 'topic':
        return t.hooks.reason.topic(t.hooks.topics[reason.topic]);
      default:
        return t.hooks.reason.general;
    }
  };
}

export function StoryCard({ entry, actions }: { entry: DigestEntry; actions: ReturnType<typeof useHooks> }) {
  const { t, fmt, company } = useDashboard();
  const th = t.hooks;
  const story = entry.news_item;
  const reasonText = useReasonText();
  const titleId = useId();
  const ideasId = useId();
  const [ideas, setIdeas] = useState<HookIdea[] | null>(null);
  const [open, setOpen] = useState(false);
  const hook = actions.hookFor(story.id);

  function toggleIdeas() {
    // Written from the profile on demand: instant, and nothing is stored until saved.
    if (!ideas) setIdeas(generateHookIdeas(story, company, t));
    setOpen((value) => !value);
  }

  return (
    <article className="db-story" aria-labelledby={titleId}>
      <div className="db-story__meta">
        <span className="db-topic" data-topic={story.topic}>
          {th.topics[story.topic]}
        </span>
        <span>{th.publishedOn(story.source_name, fmt.day(story.published_at))}</span>
        {story.import_source === 'sample' && <DataBadge kind="sample" />}
        {story.import_source === 'manual' && <DataBadge kind="manual" />}
      </div>
      <h3 id={titleId} className="db-story__title">
        {story.title}
      </h3>
      <p className="db-story__summary">{story.summary}</p>
      <div className="db-story__why">
        <Sparkles aria-hidden="true" />
        <span>{reasonText(entry.reason)}</span>
        <span aria-label={th.matchLabel(entry.relevance_score)}>
          <MatchPill score={entry.relevance_score} label={th.match(entry.relevance_score)} />
        </span>
      </div>
      <div className="db-story__actions">
        <Button variant="secondary" size="sm" icon={<WandSparkles aria-hidden="true" />} aria-expanded={open} aria-controls={open ? ideasId : undefined} onClick={toggleIdeas}>
          {open ? th.hideIdeas : th.turnIntoHook}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          aria-pressed={Boolean(hook)}
          aria-label={th.saveStoryLabel(story.title)}
          loading={actions.isPending(`story:${story.id}`)}
          icon={hook ? <BookmarkCheck aria-hidden="true" /> : <Bookmark aria-hidden="true" />}
          data-active={hook ? '' : undefined}
          onClick={() => actions.toggleStory(story)}
        >
          {hook ? th.savedStory : th.saveStory}
        </Button>
        <ExternalLink href={story.source_url} label={th.readOriginalLabel(story.title)} className="db-story__link">
          {th.readOriginal}
        </ExternalLink>
      </div>
      {story.import_source === 'sample' && <p className="db-fineprint">{th.sampleLink}</p>}
      {open && ideas && (
        <HookIdeas
          id={ideasId}
          ideas={ideas}
          savedKinds={hook?.ideas.map((i) => i.kind) ?? []}
          savingKind={actions.pendingIdea(story.id)}
          onToggleSave={(idea) => actions.toggleIdea(story, idea)}
        />
      )}
    </article>
  );
}
