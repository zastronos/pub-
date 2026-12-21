const CODE = /^[a-hjkmnp-z2-9]{6}$/;

/** Finds the invite code in what someone typed or pasted: a code, or a whole invite link. */
export function readCode(text: string): string | null {
  const code = text
    .slice(text.lastIndexOf('#') + 1)
    .replace(/\s/g, '')
    .toLowerCase();
  return CODE.test(code) ? code : null;
}

/** The code goes after a #, which browsers keep to themselves, so it never reaches a server log. */
export function inviteLink(code: string): string {
  return `${location.origin}${import.meta.env.BASE_URL}#${code}`;
}
