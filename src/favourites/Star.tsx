/** An outline, or filled in for a favourite. It is only for show, so say the same in words nearby. */
export function Star({ filled }: { filled: boolean }) {
  return (
    <svg className="star" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="m12 2.8 2.8 5.9 6.4.8-4.7 4.5 1.2 6.4-5.7-3.1-5.7 3.1 1.2-6.4-4.7-4.5 6.4-.8z"
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
