import { useState } from 'react';

export function CopyButton({ label, text }: { label: string; text: string }) {
  const [result, setResult] = useState('');

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setResult('Copied');
    } catch {
      setResult('Could not copy. Press and hold the code instead.');
    }
  }

  return (
    <>
      <button type="button" className="secondary" onClick={copy}>
        {label}
      </button>
      <p className="quiet" role="status">
        {result}
      </p>
    </>
  );
}
