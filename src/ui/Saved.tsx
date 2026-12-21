interface Props {
  /** What was saved, such as "£4.20", or undefined when there is nothing to undo. */
  what: string | undefined;
  busy: boolean;
  onUndo: () => void;
}

/** Says that something was saved, with a way to take it back. */
export function Saved({ what, busy, onUndo }: Props) {
  return (
    <div className="saved">
      <p role="status">{what ? `Saved ${what}.` : ''}</p>
      {what ? (
        <button type="button" className="plain" disabled={busy} onClick={onUndo}>
          Undo
        </button>
      ) : null}
    </div>
  );
}
