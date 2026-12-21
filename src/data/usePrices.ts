import { loadPrices } from './prices';
import { useServerData } from './useServerData';

/** Every pub's price, kept up to date as friends add them. */
export const usePrices = () => useServerData(loadPrices);
