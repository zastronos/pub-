import { leaveNight, startNight, type Night, type Person } from '../data/membership';
import type { CheckIn } from '../data/checkIns';
import type { Pub } from '../data/pubs';
import { ConfirmButton } from '../ui/ConfirmButton';
import { Problem } from '../ui/Problem';
import { Refusal, useAction } from '../ui/useAction';
import { InviteDetails } from './InviteDetails';
import { REFUSALS } from './constants';
import { PeopleList } from './PeopleList';

async function replaceLink() {
  const result = await startNight();
  if (result !== 'started') throw new Refusal(REFUSALS[result]);
}

interface Props {
  me: Person;
  night: Night;
  pubs: Pub[];
  checkIns: CheckIn[];
  onChange: () => Promise<void>;
}

export function NightCard({ me, night, pubs, checkIns, onChange }: Props) {
  const { busy, problem, run } = useAction();
  const change = (action: () => Promise<void>) => run(() => action().then(onChange));

  return (
    <section className="card" aria-labelledby="night-title">
      <h2 id="night-title">Your night</h2>
      <InviteDetails night={night} />
      <h3>Who is on it</h3>
      <PeopleList people={night.people} me={me} pubs={pubs} checkIns={checkIns} />

      <Problem>{problem}</Problem>
      {night.isMine ? (
        <ConfirmButton
          label="Make a new link"
          warning="This link stops working, and everyone on the night has to join again."
          confirmLabel="Replace it"
          busy={busy}
          onConfirm={() => change(replaceLink)}
        />
      ) : null}
      <ConfirmButton
        label="Leave the night"
        warning="You will need the code to come back."
        confirmLabel="Leave"
        busy={busy}
        onConfirm={() => change(leaveNight)}
      />
    </section>
  );
}
