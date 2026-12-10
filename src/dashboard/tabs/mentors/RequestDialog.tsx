import { useId, useRef, useState, type FormEvent } from 'react';
import type { Mentor, MentorSession } from '../../backend/types';
import { Dialog } from '../../components/overlay';
import { nextSlots } from '../../lib/mentors';
import { Button, FieldError, TextArea, TextInput, charCount, cx } from '../../shared';
import { useDashboard } from '../../state/DashboardContext';

const MESSAGE_MAX = 500;
const TOPIC_MAX = 80;
const MAX_SLOTS = 3;
const OTHER = '__other';

/** Opened from a mentor card. Kept mounted between openings so it can animate out. */
export function RequestDialog({ mentor, open, onClose, onSent }: { mentor: Mentor | null; open: boolean; onClose: () => void; onSent: (session: MentorSession) => void }) {
  const { t, backend, company, fmt, now, notify } = useDashboard();
  const tm = t.mentors;
  const [topic, setTopic] = useState('');
  const [otherTopic, setOtherTopic] = useState('');
  const [message, setMessage] = useState('');
  const [slots, setSlots] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const topicRef = useRef<HTMLFieldSetElement>(null);
  const otherRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const slotsRef = useRef<HTMLFieldSetElement>(null);
  const topicLegend = useId();
  const slotsLegend = useId();

  const available = mentor ? nextSlots(mentor, now, 6) : [];

  const errors = {
    topic: !topic ? tm.errors.topic : null,
    other: topic === OTHER && !otherTopic.trim() ? tm.errors.otherRequired : topic === OTHER && charCount(otherTopic.trim()) > TOPIC_MAX ? tm.errors.tooLong(TOPIC_MAX) : null,
    message: !message.trim() ? tm.errors.message : charCount(message.trim()) > MESSAGE_MAX ? tm.errors.tooLong(MESSAGE_MAX) : null,
    slots: slots.length === 0 ? tm.errors.slots : null,
  };
  // Over-length text shows straight away; missing answers only after a submit attempt.
  const show = (key: keyof typeof errors) => (submitted || (key === 'message' && charCount(message.trim()) > MESSAGE_MAX) ? errors[key] : null);

  function reset() {
    setTopic('');
    setOtherTopic('');
    setMessage('');
    setSlots([]);
    setSubmitted(false);
    setFailed(false);
  }

  function close() {
    onClose();
    setTimeout(reset, 200);
  }

  function toggleSlot(iso: string) {
    setSlots((list) => (list.includes(iso) ? list.filter((s) => s !== iso) : list.length >= MAX_SLOTS ? list : [...list, iso]));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!mentor) return;
    setSubmitted(true);
    setFailed(false);
    if (errors.topic) return topicRef.current?.querySelector('input')?.focus();
    if (errors.other) return otherRef.current?.focus();
    if (errors.message) return messageRef.current?.focus();
    if (errors.slots) return slotsRef.current?.querySelector('input')?.focus();
    setSending(true);
    try {
      const session = await backend.requestSession(company, {
        mentor_id: mentor.id,
        topic: topic === OTHER ? otherTopic.trim() : tm.expertise[topic as keyof typeof tm.expertise],
        message: message.trim(),
        requested_slots: slots,
      });
      onSent(session);
      notify(tm.sent(mentor.name));
      close();
    } catch {
      setFailed(true);
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title={mentor ? tm.dialogTitle(mentor.name) : ''}
      description={tm.dialogSubtitle}
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form="db-request-session" loading={sending}>
            {tm.submit}
          </Button>
        </>
      }
    >
      {mentor && (
        <form id="db-request-session" className="db-form" noValidate onSubmit={submit}>
          <fieldset ref={topicRef} className="db-fieldset" aria-describedby={show('topic') ? 'db-topic-error' : undefined}>
            <legend id={topicLegend} className="ob-label">
              {tm.topicLabel}
            </legend>
            <div className="db-radio-chips">
              {[...mentor.expertise, OTHER].map((value) => (
                <label key={value} className={cx('db-radio-chip', topic === value && 'is-checked')}>
                  <input type="radio" name="topic" value={value} checked={topic === value} onChange={() => setTopic(value)} />
                  {value === OTHER ? tm.topicOther : tm.expertise[value as keyof typeof tm.expertise]}
                </label>
              ))}
            </div>
            <FieldError id="db-topic-error" message={show('topic')} />
          </fieldset>

          {topic === OTHER && (
            <div className="db-reveal">
              <TextInput
                id="db-topic-other"
                inputRef={otherRef}
                label={tm.topicOtherLabel}
                placeholder={tm.topicOtherPlaceholder}
                value={otherTopic}
                onChange={(e) => setOtherTopic(e.target.value)}
                error={show('other')}
                count={{ value: otherTopic, max: TOPIC_MAX }}
              />
            </div>
          )}

          <TextArea
            id="db-request-message"
            inputRef={messageRef}
            label={tm.messageLabel}
            hint={tm.messageHint}
            placeholder={tm.messagePlaceholder}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            error={show('message')}
            count={{ value: message, max: MESSAGE_MAX }}
          />

          <fieldset ref={slotsRef} className="db-fieldset" aria-describedby={`db-slots-hint${show('slots') ? ' db-slots-error' : ''}`}>
            <legend id={slotsLegend} className="ob-label">
              {tm.slotsLabel}
            </legend>
            <p id="db-slots-hint" className="ob-hint">
              {tm.slotsHint}
            </p>
            <div className="db-slots">
              {available.map((slot) => {
                const iso = slot.toISOString();
                const checked = slots.includes(iso);
                const disabled = !checked && slots.length >= MAX_SLOTS;
                return (
                  <label key={iso} className={cx('db-slot', checked && 'is-checked', disabled && 'is-disabled')}>
                    <input type="checkbox" checked={checked} disabled={disabled} onChange={() => toggleSlot(iso)} />
                    <span className="db-slot__day">{fmt.day(slot)}</span>
                    <span className="db-slot__time">{fmt.time(slot)}</span>
                  </label>
                );
              })}
            </div>
            <FieldError id="db-slots-error" message={show('slots')} />
          </fieldset>

          {failed && (
            <p className="ob-alert" role="alert">
              {tm.errors.failed}
            </p>
          )}
        </form>
      )}
    </Dialog>
  );
}

