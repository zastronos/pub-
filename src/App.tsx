import { InstallGuide } from './InstallGuide';
import { isInstalled } from './installed';

export function App() {
  return (
    <main className="screen">
      <header>
        <h1>Wishaw pubs</h1>
        <p className="quiet">Pick a pub with your friends.</p>
      </header>
      {isInstalled() ? null : <InstallGuide />}
    </main>
  );
}
