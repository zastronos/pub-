import { useEffect, useRef } from 'react';

interface Props {
  title: string;
  children?: string;
}

/** The top of a screen. Moving to a screen starts at its title, for eyes and screen readers alike. */
export function Header({ title, children }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [title]);

  return (
    <header>
      <h1 ref={heading} tabIndex={-1}>
        {title}
      </h1>
      {children ? <p className="quiet">{children}</p> : null}
    </header>
  );
}
