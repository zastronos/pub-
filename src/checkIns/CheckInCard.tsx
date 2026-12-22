import { links } from '../app/route';
import { checkIn, checkOut, type CheckIn } from '../data/checkIns';
import type { ServerData } from '../data/useServerData';
import { Problem } from '../ui/Problem';
import { Refusal, useAction } from '../ui/useAction';
import { whoIsHere } from './whoIsHere';

interface Props {
  pubId: string;
  checkIns: ServerData<CheckIn[]>;
  isOnNight: boolean;
}

/** Which friends are at one pub, with a way to join them. */
export function CheckInCard({ pubId, checkIns: { data, failed, refresh }, isOnNight }: Props) {
  return (
    <section className="card" aria-labelledby="here-title">
      <h2 id="here-title">Who is here?</h2>
      {isOnNight ? null : <NoNight />}
      {isOnNight && data ? <Here pubId={pubId} checkIns={data} onChange={refresh} /> : null}
      {isOnNight && !data ? (
        <p role="status">{failed ? 'This could not load. Trying again…' : 'Loading…'}</p>
      ) : null}
    </section>
  );
}

function NoNight() {
  return (
    <>
      <p>Start or join a night to tell your friends where you are.</p>
      <a className="button secondary" href={links.night}>
        Go to Tonight
      </a>
    </>
  );
}

interface HereProps {
  pubId: string;
  checkIns: CheckIn[];
  onChange: () => Promise<void>;
}

function Here({ pubId, checkIns, onChange }: HereProps) {
  const { busy, problem, run } = useAction();
  const myPub = checkIns.find(({ isMe }) => isMe)?.pubId;
  const isHere = myPub === pubId;

  async function change() {
    if (isHere) await checkOut();
    else if (!(await checkIn(pubId))) throw new Refusal('Your night has ended. Start a new one.');
    await onChange();
  }

  return (
    <>
      <p role="status">{whoIsHere(pubId, checkIns) ?? 'Nobody from your night yet.'}</p>
      <button
        type="button"
        className={isHere ? 'secondary' : 'primary'}
        disabled={busy}
        onClick={() => void run(change)}
      >
        {isHere ? 'Check out' : 'I’m here'}
      </button>
      <Problem>{problem}</Problem>
      <p className="quiet small">
        {myPub && !isHere ? 'This checks you out of the pub you are in now. ' : ''}
        Only people on your night see this, and they may get a notification. It ends after 3 hours,
        or at 6am.
      </p>
    </>
  );
}
