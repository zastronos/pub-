import { links } from '../app/route';
import type { CheckIn } from '../data/checkIns';
import type { Person } from '../data/membership';
import type { Pub } from '../data/pubs';

interface Props {
  people: Person[];
  me: Person;
  pubs: Pub[];
  checkIns: CheckIn[];
}

/** Everyone on the night, and the pub each one is in if they have checked in. */
export function PeopleList({ people, me, pubs, checkIns }: Props) {
  const pubOf = ({ id }: Person) => {
    const pubId = checkIns.find(({ personId }) => personId === id)?.pubId;
    return pubs.find((pub) => pub.id === pubId);
  };
  return (
    <ul className="people">
      {people.map((person) => {
        const pub = pubOf(person);
        return (
          <li key={person.id}>
            {person.name}
            {person.id === me.id ? <span className="quiet"> (you)</span> : null}
            {pub ? (
              <>
                {' at '}
                <a href={links.pub(pub.id)}>{pub.name}</a>
              </>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
