import { TextField } from '../ui/TextField';

interface Props {
  value: string;
  onChange: (name: string) => void;
}

/** The database allows 30 characters too, so change both together. */
export function NameField(props: Props) {
  return <TextField label="Your name" autoComplete="given-name" maxLength={30} {...props} />;
}
