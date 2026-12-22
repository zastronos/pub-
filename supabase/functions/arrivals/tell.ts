// The part of the function that needs neither Deno nor a database, so that unit tests can run it.

/** One phone to tell, as the database's claim_arrival gives it. */
export interface Phone {
  person: string;
  pub: string;
  pub_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

/** What public/sw.js shows. */
export const arrivalMessage = ({ person, pub, pub_id }: Phone) =>
  JSON.stringify({
    title: `${person} is at ${pub}`,
    body: 'Tap to see who else is there.',
    pubId: pub_id,
  });

interface Senders {
  /** Sends one notification, and gives back the delivery company's HTTP status. */
  send: (phone: Phone, message: string) => Promise<number>;
  forget: (endpoint: string) => Promise<void>;
}

/** Tells every phone, and gives back how many were reached. One failure does not stop the rest. */
export async function tellPhones(phones: Phone[], { send, forget }: Senders): Promise<number> {
  const results = await Promise.allSettled(
    phones.map(async (phone) => {
      const status = await send(phone, arrivalMessage(phone));
      // The person took the app off their phone, or turned notifications off in Settings.
      if (status === 404 || status === 410) await forget(phone.endpoint);
      else if (status >= 300) console.error('A notification was refused with status', status);
      return status < 300;
    }),
  );
  for (const result of results)
    if (result.status === 'rejected') console.error('A notification failed', result.reason);
  return results.filter((result) => result.status === 'fulfilled' && result.value).length;
}
