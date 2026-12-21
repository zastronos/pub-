import type { Night } from '../data/membership';
import { CopyButton } from '../ui/CopyButton';
import { inviteLink } from './invite';

const endsAt = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
  timeZone: 'Europe/London',
});

async function share(url: string) {
  try {
    await navigator.share({ title: 'Wishaw pubs', text: 'Join me tonight', url });
  } catch {
    // Closing the share sheet lands here too, and needs no message.
  }
}

export function InviteDetails({ night }: { night: Night }) {
  const link = inviteLink(night.code);
  return (
    <>
      <p className="code">{night.code.toUpperCase()}</p>
      <p className="quiet">
        Ends {endsAt.format(night.endsAt)}. Everything about it is then deleted.
      </p>
      {'share' in navigator ? (
        <button type="button" className="primary" onClick={() => share(link)}>
          Invite friends
        </button>
      ) : null}
      <CopyButton label="Copy the link" text={link} />
    </>
  );
}
