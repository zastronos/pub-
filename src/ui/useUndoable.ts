import { useState } from 'react';
import { Refusal, useAction } from './useAction';

export interface SavedThing {
  id: string;
  /** What to call it, such as "£4.20". */
  what: string;
}

interface Options {
  /** Tells the server to forget it. False when it is too late. */
  takeBack: (id: string) => Promise<boolean>;
  /** Runs after something was saved or taken back. */
  onChange: () => Promise<void>;
}

/** Saves things one at a time, and can undo the last one. */
export function useUndoable({ takeBack, onChange }: Options) {
  const [saved, setSaved] = useState<SavedThing>();
  const { busy, problem, run } = useAction();

  function save(add: () => Promise<SavedThing>) {
    void run(async () => {
      setSaved(await add());
      await onChange();
    });
  }

  function undo() {
    void run(async () => {
      if (!saved) return;
      const undone = await takeBack(saved.id);
      setSaved(undefined);
      if (!undone) throw new Refusal('It is too late to undo that. Save the right one instead.');
      await onChange();
    });
  }

  return { what: saved?.what, busy, problem, save, undo };
}
