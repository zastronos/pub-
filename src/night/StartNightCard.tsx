import { startNight } from '../data/membership';
import { Problem } from '../ui/Problem';
import { useAction } from '../ui/useAction';

export function StartNightCard({ onChange }: { onChange: () => Promise<void> }) {
  const { busy, problem, run } = useAction();

  return (
    <section className="card" aria-labelledby="start-title">
      <h2 id="start-title">Start a night</h2>
      <p>You get a link to send to your friends. It works until 6am.</p>
      <Problem>{problem}</Problem>
      <button
        type="button"
        className="primary"
        disabled={busy}
        onClick={() => run(() => startNight().then(onChange))}
      >
        Start a night
      </button>
    </section>
  );
}
