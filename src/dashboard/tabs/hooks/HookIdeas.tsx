import { useId } from 'react';
import { Bookmark, BookmarkCheck, MessageSquare, Smartphone, Video } from 'lucide-react';
import type { HookIdea, IdeaKind } from '../../backend/types';
import { CopyButton } from '../../components/ui';
import { Button } from '../../shared';
import { useDashboard } from '../../state/DashboardContext';

const ICONS: Record<IdeaKind, typeof Video> = { social_post: Smartphone, short_video: Video, outreach: MessageSquare };

/** The three ideas for one story. Each can be copied or saved on its own. */
export function HookIdeas({
  id,
  ideas,
  savedKinds,
  savingKind,
  onToggleSave,
}: {
  id: string;
  ideas: HookIdea[];
  savedKinds: IdeaKind[];
  savingKind: IdeaKind | null;
  onToggleSave: (idea: HookIdea) => void;
}) {
  const { t } = useDashboard();
  const th = t.hooks;
  const headingId = useId();
  return (
    <section id={id} className="db-ideas" aria-labelledby={headingId}>
      <h4 id={headingId} className="db-label">
        {th.ideasTitle}
      </h4>
      <ol className="db-ideas__list">
        {ideas.map((idea) => {
          const Icon = ICONS[idea.kind];
          const label = th.ideaKinds[idea.kind];
          const saved = savedKinds.includes(idea.kind);
          return (
            <li key={idea.kind} className="db-idea">
              <div className="db-idea__head">
                <span className="db-idea__kind">
                  <Icon aria-hidden="true" />
                  {label}
                </span>
              </div>
              <p className="db-idea__text">{idea.text}</p>
              <div className="db-idea__actions">
                <CopyButton text={idea.text} label={th.copyIdeaLabel(label)} />
                <Button
                  variant="ghost"
                  size="sm"
                  aria-pressed={saved}
                  aria-label={th.saveIdeaLabel(label)}
                  loading={savingKind === idea.kind}
                  icon={saved ? <BookmarkCheck aria-hidden="true" /> : <Bookmark aria-hidden="true" />}
                  onClick={() => onToggleSave(idea)}
                  data-active={saved || undefined}
                >
                  {saved ? th.ideaSaved : th.saveIdea}
                </Button>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
