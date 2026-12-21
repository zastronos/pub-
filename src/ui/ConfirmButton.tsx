import { useState } from 'react';

interface Props {
  label: string;
  /** What will happen, shown before anything is done. */
  warning: string;
  confirmLabel: string;
  busy: boolean;
  onConfirm: () => void;
}

/** A button for something that cannot be undone. It asks before it acts. */
export function ConfirmButton({ label, warning, confirmLabel, busy, onConfirm }: Props) {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <button type="button" className="plain" onClick={() => setAsking(true)}>
        {label}
      </button>
    );
  }
  return (
    <div className="confirm" role="group" aria-label={label}>
      <p>{warning}</p>
      <div className="row">
        {/* Focus starts on the safe choice. */}
        <button type="button" className="plain" autoFocus onClick={() => setAsking(false)}>
          Cancel
        </button>
        <button
          type="button"
          className="danger"
          disabled={busy}
          onClick={() => {
            setAsking(false);
            onConfirm();
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  );
}
