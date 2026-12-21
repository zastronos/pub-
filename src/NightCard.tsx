import { inviteLink } from './invite';
import { leaveNight, startNight, type Membership, type Night } from './membership';
import { ConfirmButton } from './ui/ConfirmButton';
import { CopyButton } from './ui/CopyButton';
import { Problem } from './ui/Problem';
import { useAction } from './ui/useAction';

const endsAt = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
  timeZone: 'Europe/London',
});

interface Props {
  me: Membership['me'];
  night: Night;
  onChange: () => Promise<void>;
}

export function NightCard({ me, night, onChange }: Props) {
  const { busy, problem, run } = useAction();
  const change = (action: () => Promise<void>) => run(() => action().then(onChange));
  const link = inviteLink(night.code);

  async function share() {
    try {
      await navigator.share({ title: 'Wishaw pubs', text: 'Join me tonight', url: link });
    } catch {
      // Closing the share sheet lands here too, and needs no message.
    }
  }

  return (
    <section className="card" aria-labelledby="night-title">
      <h2 id="night-title">Your night</h2>
      <p className="code">{night.code.toUpperCase()}</p>
      <p className="quiet">
        Ends {endsAt.format(night.endsAt)}. Everything about it is then deleted.
      </p>
      {'share' in navigator ? (
        <button type="button" className="primary" onClick={share}>
          Invite friends
        </button>
      ) : null}
      <CopyButton label="Copy the link" text={link} />

      <h3>Who is on it</h3>
      <ul className="people">
        {night.people.map((person) => (
          <li key={person.id}>
            {person.name}
            {person.id === me.id ? <span className="quiet"> (you)</span> : null}
          </li>
        ))}
      </ul>

      <Problem>{problem}</Problem>
      {night.isMine ? (
        <ConfirmButton
          label="Make a new link"
          warning="This link stops working, and everyone on the night has to join again."
          confirmLabel="Replace it"
          busy={busy}
          onConfirm={() => change(startNight)}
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
