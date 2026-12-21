import type { Level } from '../data/notes';
import { GLASS_BOTTOM, GLASS_TOPS } from './constants';

/** A pint glass that is fuller the busier a pub is. Always beside words that say the same. */
export function Glass({ level, faded = false }: { level: Level | undefined; faded?: boolean }) {
  const top = level === undefined ? undefined : GLASS_TOPS[level];
  return (
    <svg className="glass" viewBox="0 0 24 32" aria-hidden="true">
      {top === undefined ? null : (
        <g opacity={faded ? 0.45 : 1}>
          <rect x="4.5" y={top} width="15" height={GLASS_BOTTOM - top} fill="#ffb300" />
          <rect x="3.5" y={top - 2} width="17" height="4" rx="2" fill="#ffe9a3" />
        </g>
      )}
      <path
        d="M3 2 L5 28 Q5.2 30 7 30 H17 Q18.8 30 19 28 L21 2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
