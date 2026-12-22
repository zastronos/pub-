import { Problem } from '../ui/Problem';
import { useAction } from '../ui/useAction';
import { EXPLANATIONS } from './constants';
import { useNotifications } from './useNotifications';

/** Turns notifications about friends arriving at pubs on and off for this phone. */
export function NotificationsCard() {
  const { state, turnOn, turnOff } = useNotifications();
  const { busy, problem, run } = useAction();
  return (
    <section className="card" aria-labelledby="notifications-title">
      <h2 id="notifications-title">Notifications</h2>
      <p role="status">{EXPLANATIONS[state]}</p>
      {state === 'off' ? (
        <button type="button" className="primary" disabled={busy} onClick={() => void run(turnOn)}>
          Turn on notifications
        </button>
      ) : null}
      {state === 'on' ? (
        <button
          type="button"
          className="secondary"
          disabled={busy}
          onClick={() => void run(turnOff)}
        >
          Turn off notifications
        </button>
      ) : null}
      {state === 'blocked' ? null : <Problem>{problem}</Problem>}
    </section>
  );
}
