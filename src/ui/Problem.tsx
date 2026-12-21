/** Always on the page, because screen readers only announce changes to an alert they already know. */
export function Problem({ children }: { children: string }) {
  return (
    <p className="problem" role="alert">
      {children}
    </p>
  );
}
