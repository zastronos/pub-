import { REFRESH_VOTE_EVERY } from './constants';
import { useServerData } from './useServerData';
import { loadVote } from './votes';

export const useVote = () => useServerData(loadVote, REFRESH_VOTE_EVERY);
