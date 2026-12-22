import { useState } from 'react';
import { CopyButton } from '../ui/CopyButton';
import { GetIn } from './GetIn';
import { isInstalled } from './installed';
import { InstallGuide } from './InstallGuide';

interface Props {
  code: string | null;
  onJoined: () => Promise<void>;
  onSignedIn: () => Promise<void>;
}

/** For someone who has not joined on this phone yet. */
export function Welcome({ code, onJoined, onSignedIn }: Props) {
  const [stayInBrowser, setStayInBrowser] = useState(false);

  if (isInstalled() || stayInBrowser) {
    return <GetIn code={code} onJoined={onJoined} onSignedIn={onSignedIn} />;
  }
  return (
    <>
      {code ? (
        <section className="card" aria-labelledby="invited-title">
          <h2 id="invited-title">You have been invited</h2>
          <p className="code">{code.toUpperCase()}</p>
          <p>You will need this code after you add the app, so copy it first.</p>
          <CopyButton label="Copy the code" text={code.toUpperCase()} />
        </section>
      ) : null}
      <InstallGuide />
      <button type="button" className="plain" onClick={() => setStayInBrowser(true)}>
        Carry on in the browser instead
      </button>
    </>
  );
}
