export function Offline({ onRetry }: { onRetry: () => void }) {
  return (
    <section className="card" role="alert">
      <h2>No connection</h2>
      <p>Check your signal and try again.</p>
      <button type="button" className="primary" onClick={onRetry}>
        Try again
      </button>
    </section>
  );
}
