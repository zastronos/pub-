// Tells a person's friends which pub they have just checked in to.
//   GET   the public key that a phone needs before it can turn notifications on
//   POST  tells the friends of whoever is signed in
// It checks who is signed in itself, so the platform's own check is off in supabase/config.jsonc.
import { createClient } from 'npm:@supabase/supabase-js@2';
import * as webpush from 'npm:web-push@4.0.0';
import { tellPhones, type Phone } from './tell.ts';

const APP = 'https://zastronos.github.io/pub-/';
/** In seconds. Hearing about it any later is no use. */
const KEEP_TRYING_FOR = 30 * 60;
const HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'GET, POST',
};

const secretKeys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
const database = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  secretKeys.default ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  { auth: { persistSession: false } },
);

async function ask(name: string, args = {}) {
  const { data, error } = await database.rpc(name, args);
  if (error) throw error;
  return data;
}

/** The keys are made the first time anyone needs them. */
async function pushKeys(): Promise<{ public_key: string; private_key: string }> {
  const [saved] = await ask('read_push_keys');
  if (saved) return saved;
  const { publicKey, privateKey } = webpush.generateVAPIDKeys();
  await ask('save_push_keys', { new_public_key: publicKey, new_private_key: privateKey });
  return (await ask('read_push_keys'))[0];
}

async function send({ endpoint, p256dh, auth }: Phone, message: string): Promise<number> {
  const { public_key: publicKey, private_key: privateKey } = await pushKeys();
  const request = await webpush.generateRequestDetails(
    { endpoint, keys: { p256dh, auth } },
    message,
    {
      TTL: KEEP_TRYING_FOR,
      urgency: 'high',
      vapidDetails: { subject: APP, publicKey, privateKey },
    },
  );
  const { status } = await fetch(request.endpoint, {
    method: request.method,
    headers: request.headers,
    body: request.body,
  });
  return status;
}

async function tellFriends(request: Request) {
  const token = (request.headers.get('Authorization') ?? '').replace('Bearer ', '');
  const { data } = await database.auth.getUser(token);
  if (!data.user) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const phones: Phone[] = await ask('claim_arrival', { arrived_id: data.user.id });
  const forget = (endpoint: string) => ask('drop_phone', { gone_endpoint: endpoint });
  return Response.json({ told: await tellPhones(phones, { send, forget }) });
}

async function answer(request: Request): Promise<Response> {
  if (request.method === 'OPTIONS') return new Response('ok');
  if (request.method === 'GET') return Response.json({ key: (await pushKeys()).public_key });
  if (request.method === 'POST') return tellFriends(request);
  return Response.json({ error: 'Use GET or POST' }, { status: 405 });
}

Deno.serve(async (request) => {
  const response = await answer(request).catch((error) => {
    console.error(error);
    return Response.json({ error: 'Something went wrong' }, { status: 500 });
  });
  for (const [name, value] of Object.entries(HEADERS)) response.headers.set(name, value);
  return response;
});
