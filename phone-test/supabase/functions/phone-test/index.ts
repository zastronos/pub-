// Throwaway function for the iPhone test: signs and sends one notification, and deletes test accounts.
// It checks the signed-in user itself, so the platform's own token check is off.
import { createClient } from "npm:@supabase/supabase-js@2";
import * as webpush from "npm:web-push@4.0.0";

const PUSH_HOSTS = [".push.apple.com", "fcm.googleapis.com", "updates.push.services.mozilla.com"];
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}")["default"] ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

async function pushKeys() {
  const read = () => admin.from("test_push_keys").select("public_key, private_key").eq("id", 1).maybeSingle();
  let { data, error } = await read();
  if (error) throw error;
  if (!data) {
    const made = webpush.generateVAPIDKeys();
    // If two calls race, the first insert wins and both read the same pair back.
    await admin.from("test_push_keys").insert({ id: 1, public_key: made.publicKey, private_key: made.privateKey });
    ({ data, error } = await read());
    if (error || !data) throw error ?? new Error("No signing keys");
  }
  return data;
}

function allowedEndpoint(value: unknown) {
  try {
    const url = new URL(String(value));
    return url.protocol === "https:" && !url.port &&
      PUSH_HOSTS.some((h) => h.startsWith(".") ? url.hostname.endsWith(h) : url.hostname === h);
  } catch {
    return false;
  }
}

// Push services want a contact address for the sender. The test site's own address will do.
function contact(req: Request) {
  const origin = req.headers.get("Origin") ?? "";
  return /^https:\/\/[a-z0-9-]+\.netlify\.app$/.test(origin) ? origin : "https://example.com";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Use POST" }, 405);
  try {
    const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
    const { data: { user } } = await admin.auth.getUser(token);
    if (!user) return reply({ error: "Not signed in" }, 401);

    const { action, subscription } = await req.json();
    if (action === "key") return reply({ publicKey: (await pushKeys()).public_key });

    if (action === "delete") {
      const { error } = await admin.auth.admin.deleteUser(user.id);
      return error ? reply({ error: error.message }, 500) : reply({ deleted: true });
    }

    if (action === "send") {
      if (!allowedEndpoint(subscription?.endpoint)) return reply({ error: "Unknown notification service" }, 400);
      const keys = await pushKeys();
      const details = await webpush.generateRequestDetails(
        subscription,
        JSON.stringify({ title: "Wishaw pubs", body: "It works! Your phone can get notifications." }),
        { TTL: 60, vapidDetails: { subject: contact(req), publicKey: keys.public_key, privateKey: keys.private_key } },
      );
      // Wait 10 seconds so the phone can be locked first, and carry on even if the page is suspended.
      const sending = new Promise((done) => setTimeout(done, 10_000)).then(async () => {
        const res = await fetch(details.endpoint, { method: details.method, headers: details.headers, body: details.body });
        const answer = (await res.text()).slice(0, 200);
        console.log("push service answered", res.status, answer);
        return { ok: res.ok, status: res.status, answer };
      });
      // deno-lint-ignore no-explicit-any
      (globalThis as any).EdgeRuntime?.waitUntil(sending.catch((e) => console.error(e)));
      return reply(await sending);
    }
    return reply({ error: "Unknown action" }, 400);
  } catch (e) {
    console.error(e);
    return reply({ error: "Something went wrong" }, 500);
  }
});
