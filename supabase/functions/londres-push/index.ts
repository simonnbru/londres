// Envoie les notifications « Flash » (photo surprise) de l'app Londres.
// Appelée chaque minute par pg_cron (en-tête x-cron-secret), ou par l'app pour un test (en-tête x-famille).
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2';

const env = (k: string) => Deno.env.get(k) ?? '';
const sb = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
webpush.setVapidDetails(env('VAPID_SUBJECT'), env('VAPID_PUBLIC'), env('VAPID_PRIVATE'));

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type, x-famille, apikey, authorization',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

async function pushTo(memberId: string, payload: Record<string, unknown>) {
  const { data: subs } = await sb.from('londres_push').select('*').eq('member_id', memberId);
  let ok = 0;
  for (const s of subs ?? []) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify(payload), { TTL: 3 * 3600, urgency: 'high' });
      ok++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      console.warn('push refusé', code, (e as Error).message);
      if (code === 404 || code === 410) await sb.from('londres_push').delete().eq('endpoint', s.endpoint);
    }
  }
  return ok;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const body = await req.json().catch(() => ({}));

  // Test depuis l'app : « Envoie-moi une notification »
  if (req.headers.get('x-famille')) {
    if (req.headers.get('x-famille')?.toLowerCase() !== env('FAMILY_CODE').toLowerCase()) return json({ error: 'code' }, 401);
    if (!body.test) return json({ error: 'test' }, 400);
    const n = await pushTo(String(body.test), { title: 'Les notifications marchent !', body: 'Tu recevras ici les Flash surprises pendant le séjour.', url: './#/' });
    return json({ sent: n });
  }

  if (req.headers.get('x-cron-secret') !== env('CRON_SECRET')) return json({ error: 'interdit' }, 401);
  const { data: due } = await sb.from('londres_reals').select('*').is('sent_at', null).lte('at', new Date().toISOString()).limit(20);
  let sent = 0;
  for (const r of due ?? []) {
    // on marque d'abord comme envoyé : jamais deux notifications pour le même Flash
    const { data: claimed } = await sb.from('londres_reals').update({ sent_at: new Date().toISOString() }).eq('id', r.id).is('sent_at', null).select();
    if (!claimed?.length) continue;
    sent += await pushTo(r.member_id, {
      title: '⚡ C’est l’heure du Flash !',
      body: 'Tu as 2 minutes : une photo de ce que tu vois + un selfie, pour la famille.',
      url: `./#/flash/${r.id}`,
      tag: 'flash',
    });
  }
  return json({ due: due?.length ?? 0, sent });
});
