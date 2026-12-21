import { useState } from 'react';
import { InstallGuide } from './InstallGuide';
import { isInstalled } from './installed';
import { JoinForm } from './JoinForm';
import { CopyButton } from './ui/CopyButton';

interface Props {
  code: string | null;
  onJoined: () => Promise<void>;
}

/** For someone who has not joined on this phone yet. */
export function Welcome({ code, onJoined }: Props) {
  const [stayInBrowser, setStayInBrowser] = useState(false);

  if (isInstalled() || stayInBrowser) {
    return <JoinForm code={code} needsName onJoined={onJoined} />;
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
