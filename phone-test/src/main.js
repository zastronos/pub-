import { createClient } from '@supabase/supabase-js';
import * as maplibre from './maplibre-gl.mjs';

const URL_ = 'https://hvytkgrjuarvturicxek.supabase.co';
const KEY = 'sb_publishable_oU4mvqkt78BePz2smKUAPw_VoaPHh0u'; // public by design; the database rules do the protecting
const db = createClient(URL_, KEY);
const $ = (id) => document.getElementById(id);
const results = { app: '', map: 'not loaded', signin: 'not tried', kept: 'not checked', push: 'not tried', seen: 'not answered' };

function mark(key, state, text) {
  results[key] = text;
  const el = $(key + '-state');
  if (el) { el.textContent = text; el.className = 'state ' + state; }
}

// 1. Home Screen
const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
mark('app', installed ? 'good' : 'todo', installed ? 'Running as an app' : 'Running in the browser');
$('app-help').hidden = installed;

// 2. Map
try {
  const map = new maplibre.Map({
    container: 'map', style: 'https://tiles.openfreemap.org/styles/liberty',
    center: [-3.9187, 55.7739], zoom: 14, attributionControl: { compact: false },
  });
  const started = performance.now();
  let loaded = false;
  map.on('load', () => { loaded = true; mark('map', 'good', 'Loaded in ' + ((performance.now() - started) / 1000).toFixed(1) + ' seconds'); });
  map.on('error', (e) => { if (!loaded) mark('map', 'bad', 'Problem: ' + (e.error?.message || 'unknown').slice(0, 120)); });
} catch (e) {
  mark('map', 'bad', 'Problem: ' + e.message);
}

// 3. Sign in with a name only
async function call(action, extra) {
  const { data } = await db.auth.getSession();
  const res = await fetch(URL_ + '/functions/v1/phone-test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + (data.session?.access_token || '') },
    body: JSON.stringify({ action, ...extra }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error || 'Server error ' + res.status);
  return body;
}

let pushKey = null;
async function showSignedIn(person, returning) {
  $('signin-form').hidden = true;
  $('signed-in').hidden = false;
  $('who').textContent = person.name;
  mark('signin', 'good', 'Signed in');
  if (returning) mark('kept', 'good', 'Still signed in after reopening');
  $('kept-help').hidden = returning;
  $('push-button').disabled = false;
  // Fetched now, because iPhone only allows the permission question straight after a tap.
  try { pushKey = (await call('key')).publicKey; mark('push', 'todo', 'Ready to send'); } catch (e) { mark('push', 'bad', 'Problem: ' + e.message); }
}

async function start() {
  const { data: { session } } = await db.auth.getSession();
  if (!session) return;
  const { data, error } = await db.from('test_people').select('name').maybeSingle();
  if (data) return showSignedIn(data, true);
  if (error) return mark('signin', 'bad', 'Problem: ' + error.message);
  await db.auth.signOut({ scope: 'local' }); // the account was deleted, or never got a name
}

$('signin-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const name = $('name').value.trim();
  if (!name) return mark('signin', 'bad', 'Type a name first');
  $('signin-button').disabled = true;
  try {
    const { data: { session } } = await db.auth.getSession();
    if (!session) {
      const { error } = await db.auth.signInAnonymously();
      if (error) throw error;
    }
    const { error } = await db.from('test_people').insert({ name });
    if (error) throw error;
    await showSignedIn({ name }, false);
  } catch (e) {
    mark('signin', 'bad', 'Problem: ' + e.message);
  } finally {
    $('signin-button').disabled = false;
  }
});

// 4. Notification
const bytes = (text) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
$('push-button').addEventListener('click', async () => {
  const button = $('push-button');
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    return mark('push', 'bad', installed ? 'Not available on this phone. It needs iOS 16.4 or later.' : 'Open it from your Home Screen first');
  }
  if (!pushKey) return mark('push', 'bad', 'Not ready yet. Wait a second and try again.');
  button.disabled = true;
  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') throw new Error('notifications were not allowed');
    const worker = await navigator.serviceWorker.ready;
    const subscription = await worker.pushManager.getSubscription()
      || await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(pushKey) });
    mark('push', 'todo', 'Coming in 10 seconds. Lock your phone now.');
    $('push-seen').hidden = false;
    const sent = await call('send', { subscription: subscription.toJSON() });
    mark('push', sent.ok ? 'good' : 'bad', sent.ok ? 'Sent' : 'Refused by the phone network: ' + sent.status);
  } catch (e) {
    // Locking the phone can cut this request off while the notification still goes out.
    if (document.hidden || e instanceof TypeError) mark('push', 'todo', 'Phone was locked before we heard back');
    else mark('push', 'bad', 'Problem: ' + e.message);
  } finally {
    button.disabled = false;
  }
});
$('seen-yes').addEventListener('click', () => mark('seen', 'good', 'It arrived'));
$('seen-no').addEventListener('click', () => mark('seen', 'bad', 'It did not arrive'));

// Results and clean-up
$('copy').addEventListener('click', async () => {
  const ios = navigator.userAgent.match(/OS (\d+[_\d]*)/);
  const text = ['iPhone test results', 'iOS: ' + (ios ? ios[1].replace(/_/g, '.') : 'not detected'), 'Home Screen: ' + results.app, 'Map: ' + results.map,
    'Sign-in: ' + results.signin, 'Stays signed in: ' + results.kept, 'Notification: ' + results.push + ', ' + results.seen].join('\n');
  try { await navigator.clipboard.writeText(text); $('copy').textContent = 'Copied'; }
  catch { $('results').textContent = text; $('results').hidden = false; }
});
$('delete').addEventListener('click', async () => {
  $('delete').disabled = true;
  try {
    const worker = await navigator.serviceWorker?.getRegistration();
    await (await worker?.pushManager?.getSubscription())?.unsubscribe();
    await call('delete');
    await db.auth.signOut({ scope: 'local' });
    location.reload();
  } catch (e) {
    $('delete').disabled = false;
    $('delete-state').textContent = 'Problem: ' + e.message;
  }
});

navigator.serviceWorker?.register('./sw.js');
start().catch((e) => mark('signin', 'bad', 'Problem: ' + e.message));
