import { useState } from 'react';
import { makeSignInCode } from '../data/membership';

/** The code that someone gets when they make an account, kept until they have saved it. */
export function useNewSignInCode() {
  const [newCode, setNewCode] = useState<string | null>(null);
  return {
    newCode,
    // They are in either way. Without a code now, they can get one from their account later.
    makeNewCode: async () => setNewCode(await makeSignInCode().catch(() => null)),
    clearNewCode: () => setNewCode(null),
  };
}
