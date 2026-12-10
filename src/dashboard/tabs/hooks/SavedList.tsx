import { useId, useState } from 'react';
import { Bookmark, Trash2, WandSparkles } from 'lucide-react';
import type { HookIdea, HookStatus, HookWithStory } from '../../backend/types';
import { CopyButton, EmptyState, ExternalLink, Segmented } from '../../components/ui';
import { generateHookIdeas } from '../../lib/ideas';
import { Button } from '../../shared';
import { useDashboard } from '../../state/DashboardContext';
import { HookIdeas } from './HookIdeas';
import type { useHooks } from './useHooks';

const STATUSES: HookStatus[] = ['idea', 'used', 'done'];

function SavedItem({ hook, actions }: { hook: HookWithStory; actions: ReturnType<typeof useHooks> }) {
  const { t, fmt, company } = useDashboard();
  const th = t.hooks;
  const story = hook.news_item;
  const titleId = useId();
  const ideasId = useId();
  const [ideas, setIdeas] = useState<HookIdea[] | null>(null);

  return (
    <li className="db-saved">
      <div className="db-saved__main">
        <div className="db-story__meta">
          <span className="db-topic" data-topic={story.topic}>
            {th.topics[story.topic]}
          </span>
          <span>{th.publishedOn(story.source_name, fmt.day(story.published_at))}</span>
        </div>
        <h3 id={titleId} className="db-saved__title">
          {story.title}
        </h3>
        <div className="db-saved__row">
          <Segmented
            label={`${th.statusLabel}: ${story.title}`}
            size="sm"
            options={STATUSES.map((s) => ({ value: s, label: th.statuses[s] }))}
            value={hook.status}
            onChange={(next) => next && actions.setStatus(hook, next)}
          />
          <ExternalLink href={story.source_url} label={th.readOriginalLabel(story.title)}>
            {th.readOriginal}
          </ExternalLink>
          <Button variant="ghost" size="sm" className="db-icon-only db-saved__remove" aria-label={`${th.removeSaved}: ${story.title}`} onClick={() => actions.remove(hook)}>
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      </div>

      {ideas ? (
        <HookIdeas
          id={ideasId}
          ideas={ideas}
          savedKinds={hook.ideas.map((i) => i.kind)}
          savingKind={actions.pendingIdea(story.id)}
          onToggleSave={(idea) => actions.toggleIdea(story, idea)}
        />
      ) : hook.ideas.length > 0 ? (
        <ul className="db-saved__ideas">
          {hook.ideas.map((idea) => (
            <li key={idea.kind} className="db-saved__idea">
              <span className="db-label">{th.ideaKinds[idea.kind]}</span>
              <p className="db-idea__text">{idea.text}</p>
              <CopyButton text={idea.text} label={th.copyIdeaLabel(th.ideaKinds[idea.kind])} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="db-saved__noideas">
          <span className="db-note">{th.savedIdeasCount(0)}</span>
          <Button variant="secondary" size="sm" icon={<WandSparkles aria-hidden="true" />} onClick={() => setIdeas(generateHookIdeas(story, company, t))}>
            {th.generateFromSaved}
          </Button>
        </div>
      )}
    </li>
  );
}

export function SavedList({ actions, status, onGoToDigest }: { actions: ReturnType<typeof useHooks>; status: HookStatus | 'all'; onGoToDigest: () => void }) {
  const { t } = useDashboard();
  const th = t.hooks;
  const list = actions.hooks.filter((h) => status === 'all' || h.status === status);

  if (!actions.hooks.length) {
    return (
      <EmptyState icon={<Bookmark />} title={th.savedEmptyTitle} body={th.savedEmptyBody}>
        <Button variant="secondary" onClick={onGoToDigest}>
          {th.goToThisWeek}
        </Button>
      </EmptyState>
    );
  }
  if (!list.length) return <p className="db-note db-note--center">{th.noStatusMatches}</p>;

  return <ul className="db-saved-list">{list.map((hook) => <SavedItem key={hook.id} hook={hook} actions={actions} />)}</ul>;
}
