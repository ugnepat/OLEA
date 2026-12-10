import { useCallback, useState } from 'react';
import type { HookIdea, HookStatus, HookWithStory, IdeaKind, NewsItem } from '../../backend/types';
import { useDashboard, useDashboardQuery } from '../../state/DashboardContext';

/** Saved stories and ideas, with every way of changing them. Shared by the digest and the Saved list. */
export function useHooks() {
  const { backend, company, notify, t } = useDashboard();
  const query = useDashboardQuery('hooks', () => backend.listHooks(company));
  const hooks = query.data ?? [];
  const [pending, setPending] = useState<string | null>(null);
  const { set } = query;

  const put = useCallback(
    (hook: HookWithStory) => set((list = []) => (list.some((h) => h.id === hook.id) ? list.map((h) => (h.id === hook.id ? hook : h)) : [hook, ...list])),
    [set],
  );
  const drop = useCallback((id: string) => set((list = []) => list.filter((h) => h.id !== id)), [set]);

  const hookFor = (storyId: string) => hooks.find((h) => h.news_item_id === storyId);

  async function run(key: string, action: () => Promise<void>) {
    setPending(key);
    try {
      await action();
    } catch {
      notify(t.common.actionFailed, { tone: 'error' });
    } finally {
      setPending(null);
    }
  }

  async function restore(hook: HookWithStory) {
    try {
      put(await backend.saveHook(company, hook.news_item, { ideas: hook.ideas, status: hook.status }));
    } catch {
      notify(t.common.actionFailed, { tone: 'error' });
    }
  }

  function remove(hook: HookWithStory) {
    return run(`story:${hook.news_item_id}`, async () => {
      await backend.deleteHook(company, hook.id);
      drop(hook.id);
      notify(t.hooks.toastStoryRemoved, { action: { label: t.common.undo, onClick: () => void restore(hook) } });
    });
  }

  function toggleStory(story: NewsItem) {
    const existing = hookFor(story.id);
    if (existing) return remove(existing);
    return run(`story:${story.id}`, async () => {
      put(await backend.saveHook(company, story, {}));
      notify(t.hooks.toastStorySaved);
    });
  }

  function toggleIdea(story: NewsItem, idea: HookIdea) {
    const existing = hookFor(story.id);
    const ideas = existing?.ideas ?? [];
    const has = ideas.some((i) => i.kind === idea.kind);
    return run(`idea:${story.id}:${idea.kind}`, async () => {
      put(await backend.saveHook(company, story, { ideas: has ? ideas.filter((i) => i.kind !== idea.kind) : [...ideas, idea] }));
      notify(has ? t.hooks.toastIdeaRemoved : t.hooks.toastIdeaSaved);
    });
  }

  /** Optimistic: the segmented control moves at once. */
  async function setStatus(hook: HookWithStory, status: HookStatus) {
    put({ ...hook, status });
    try {
      put(await backend.saveHook(company, hook.news_item, { status }));
    } catch {
      put(hook);
      notify(t.common.actionFailed, { tone: 'error' });
    }
  }

  const isPending = (key: string) => pending === key;
  const pendingIdea = (storyId: string): IdeaKind | null =>
    pending?.startsWith(`idea:${storyId}:`) ? (pending.split(':')[2] as IdeaKind) : null;

  return { query, hooks, hookFor, toggleStory, toggleIdea, setStatus, remove, isPending, pendingIdea };
}
