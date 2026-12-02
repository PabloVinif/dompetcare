// Anonymous WhatsApp click counter: one row per day and button, no cookie, no visitor data.
// Cloudflare Pages needs: D1 binding DB, secret SENHA (to read the numbers).
const SERVICOS = ['hospedagem', 'dogwalker', 'petsitter', 'catsitter', 'geral', 'formulario'];
const TABELA = 'CREATE TABLE IF NOT EXISTS cliques (dia TEXT, servico TEXT, n INTEGER NOT NULL, PRIMARY KEY (dia, servico))';
const hoje = () => new Date().toLocaleDateString('sv', { timeZone: 'America/Sao_Paulo' });   // yyyy-mm-dd
const semCache = { 'Cache-Control': 'no-store' };

// ponytail: anyone can fake clicks with a script; add a Cloudflare rate limit rule if the numbers ever look odd
export async function onRequestPost({ request, env }) {
  if (request.headers.get('Origin') !== new URL(request.url).origin) return new Response(null, { status: 403 });
  const servico = await request.text();
  if (!SERVICOS.includes(servico)) return new Response(null, { status: 400 });
  await env.DB.batch([
    env.DB.prepare(TABELA),
    env.DB.prepare('INSERT INTO cliques VALUES (?, ?, 1) ON CONFLICT (dia, servico) DO UPDATE SET n = n + 1').bind(hoje(), servico),
  ]);
  return new Response(null, { status: 204 });
}

export async function onRequestGet({ request, env }) {
  if (!env.SENHA || request.headers.get('X-Senha') !== encodeURIComponent(env.SENHA)) return new Response(null, { status: 401, headers: semCache });
  const [, r] = await env.DB.batch([
    env.DB.prepare(TABELA),
    env.DB.prepare('SELECT dia, servico, n FROM cliques ORDER BY dia'),
  ]);
  return Response.json({ hoje: hoje(), linhas: r.results }, { headers: semCache });
}
