interface Option<T extends string> {
  value: T;
  label: string;
}

interface SegmentedToggleProps<T extends string> {
  label: string;
  options: readonly [Option<T>, Option<T>];
  value: T;
  onChange: (value: T) => void;
}

/**
 * Two-option toggle. The visible "active" state is a clipped duplicate of the
 * labels (see .ob-seg__active in onboarding.css); the real buttons sit underneath.
 */
export function SegmentedToggle<T extends string>({ label, options, value, onChange }: SegmentedToggleProps<T>) {
  const index = Math.max(0, options.findIndex((option) => option.value === value));
  return (
    <div className="ob-seg" role="group" aria-label={label} data-index={index}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="ob-seg__btn"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
      <div className="ob-seg__indicator" aria-hidden="true">
        <div className="ob-seg__active">
          {options.map((option) => (
            <span key={option.value}>{option.label}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
