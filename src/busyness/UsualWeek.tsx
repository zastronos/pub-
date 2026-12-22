import type { Average } from '../data/notes';
import { levelName } from './busyness';
import { DAYS, WEEK_BANDS } from './constants';
import { Glass } from './Glass';
import { usualAt } from './usual';

/** What to expect through the week, for planning ahead. */
export function UsualWeek({ pubId, averages }: { pubId: string; averages: Average[] | undefined }) {
  return (
    <details>
      <summary>See a usual week</summary>
      <table className="usual-week">
        <thead>
          <tr>
            <td />
            {WEEK_BANDS.map(({ band, name }) => (
              <th key={band} scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DAYS.map((name, index) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              {WEEK_BANDS.map(({ band }) => {
                const { level } = usualAt(pubId, { day: index + 1, band }, averages);
                return (
                  <td key={band}>
                    <Glass level={level} look="usual" />
                    {levelName(level)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
