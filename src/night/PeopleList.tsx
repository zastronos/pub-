import type { Person } from '../data/membership';

export function PeopleList({ people, me }: { people: Person[]; me: Person }) {
  return (
    <ul className="people">
      {people.map((person) => (
        <li key={person.id}>
          {person.name}
          {person.id === me.id ? <span className="quiet"> (you)</span> : null}
        </li>
      ))}
    </ul>
  );
}
