import { startFirstNight, startNight } from '../data/membership';
import { Problem } from '../ui/Problem';
import { Refusal, useAction } from '../ui/useAction';
import { REFUSALS } from './constants';

interface Props {
  /** What someone new has typed as their name. Members already have one, so leave it out. */
  name?: string;
  onStarted: () => Promise<void>;
}

export function StartNightCard({ name, onStarted }: Props) {
  const { busy, problem, run } = useAction();

  const start = () =>
    run(async () => {
      if (name === undefined) {
        await startNight();
      } else {
        if (!name.trim()) throw new Refusal(REFUSALS.name_needed);
        const result = await startFirstNight(name.trim());
        if (result !== 'started') throw new Refusal(REFUSALS[result]);
      }
      await onStarted();
    });

  return (
    <section className="card" aria-labelledby="start-title">
      <h2 id="start-title">Start a night</h2>
      <p>You get a link to send to your friends. It works until 6am.</p>
      <Problem>{problem}</Problem>
      <button type="button" className="primary" disabled={busy} onClick={start}>
        Start a night
      </button>
    </section>
  );
}
