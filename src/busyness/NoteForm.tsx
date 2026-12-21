import { useState } from 'react';
import { addNote, undoNote, type Source } from '../data/notes';
import { Problem } from '../ui/Problem';
import { Saved } from '../ui/Saved';
import { useUndoable } from '../ui/useUndoable';
import { LEVELS, SOURCES } from './constants';
import { Glass } from './Glass';

interface Props {
  pubId: string;
  onChange: () => Promise<void>;
}

/** One tap on a level saves it. Where the news came from starts on the likeliest answer. */
export function NoteForm({ pubId, onChange }: Props) {
  const [source, setSource] = useState<Source>('there');
  const { what, busy, problem, save, undo } = useUndoable({ takeBack: undoNote, onChange });

  return (
    <>
      <SourcePicker chosen={source} onChoose={setSource} />
      <div className="levels" role="group" aria-label="Say how busy it is">
        {LEVELS.map(({ level, name }) => (
          <button
            key={level}
            type="button"
            className="secondary"
            disabled={busy}
            onClick={() =>
              save(async () => ({
                id: await addNote(pubId, level, source),
                what: name.toLowerCase(),
              }))
            }
          >
            <Glass level={level} />
            {name}
          </button>
        ))}
      </div>
      <Problem>{problem}</Problem>
      <Saved what={what} busy={busy} onUndo={undo} />
      <p className="quiet small">
        Everyone with the app sees the level. Only people on your night see your name, until 6am.
      </p>
    </>
  );
}

interface PickerProps {
  chosen: Source;
  onChoose: (source: Source) => void;
}

function SourcePicker({ chosen, onChoose }: PickerProps) {
  return (
    <div className="sources" role="group" aria-label="How you know">
      {SOURCES.map(({ source, label }) => (
        <button
          key={source}
          type="button"
          className="secondary choice"
          aria-pressed={source === chosen}
          onClick={() => onChoose(source)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
