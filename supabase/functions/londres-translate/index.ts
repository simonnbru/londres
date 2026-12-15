// Traduction pour l'app Londres, avec DeepL.
// La clé DeepL reste ici, côté serveur (secret DEEPL_KEY) : elle n'est jamais dans le code public de l'app.
// Sans clé, on répond { error: 'nokey' } et l'app se rabat sur le traducteur gratuit MyMemory.
const env = (k: string) => Deno.env.get(k) ?? '';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type, x-famille, apikey, authorization',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if ((req.headers.get('x-famille') ?? '').toLowerCase() !== env('FAMILY_CODE').toLowerCase()) return json({ error: 'code' }, 401);
  const body = await req.json().catch(() => ({}));
  const text = String(body.text ?? '').trim().slice(0, 1500);
  const to = body.to === 'fr' ? 'FR' : 'EN-GB';
  if (!text) return json({ error: 'vide' }, 400);

  const key = env('DEEPL_KEY');
  if (!key) return json({ error: 'nokey' });
  // Les clés gratuites finissent par « :fx » et passent par api-free.deepl.com
  const host = key.endsWith(':fx') ? 'https://api-free.deepl.com' : 'https://api.deepl.com';
  const r = await fetch(`${host}/v2/translate`, {
    method: 'POST',
    headers: { Authorization: `DeepL-Auth-Key ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: [text], target_lang: to, source_lang: to === 'FR' ? 'EN' : 'FR' }),
  });
  if (!r.ok) {
    console.warn('DeepL', r.status, await r.text());
    return json({ error: r.status === 456 ? 'quota' : 'deepl' });
  }
  const d = await r.json();
  return json({ text: d.translations?.[0]?.text ?? '', engine: 'deepl' });
});
