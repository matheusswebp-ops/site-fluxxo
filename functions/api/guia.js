// Contatos dos materiais (guias) do fluxxo.io
//
// POST    público     → grava um contato
// GET     com senha   → lista os contatos (painel fluxxo.io/guia-contatos)
// DELETE  com senha   → apaga um contato
//
// Usa o mesmo KV já ligado no projeto (CANDIDATURAS), sempre com o prefixo "g:".
// A senha não fica no repositório: aqui só o SHA-256 dela.

const PREFIXO = 'g:';
// Material novo: uma linha aqui (endereço da página → nome no painel) e a página
// manda esse mesmo endereço no campo "material" do formulário.
const MATERIAIS = {
  'guia-editar-video': 'Editar vídeos com Claude',
  'guia-ferramentas': '8 ferramentas de vídeo',
  'guia-criar-com-ia': '15 coisas com IA',
  'guia-vagas': 'IA que caça vaga',
  'guia-motion': 'Vídeo explicativo com Claude',
  'guia-proativo': 'Claude proativo',
  'guia-lista-de-clientes': 'Lista de clientes',
  'guia-cliente-nas-redes': 'Cliente nas redes',
  'guia-loja': 'Loja ligada no Meta Ads',
  'guia-equipe': '5 funcionários de IA',
  'guia-3d': 'Vídeo 2D para 3D',
  'guia-skills': '5 skills do mês',
  'guia-editor': 'Edição de Reels',
  'guia-clientes-novos': 'Agente que acha clientes',
  'guia-site': 'Pedir um site pro Claude',
};
const HASH_SENHA = 'a34d4ee787dd7a4a5322cc440c69765014fd1cf94dcf84424dd3c34a72f76787';
const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];

const json = (dados, status = 200) =>
  new Response(JSON.stringify(dados), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
  });

const mesmaOrigem = request => request.headers.get('origin') === new URL(request.url).origin;
const texto = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

async function autorizado(request) {
  const senha = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!senha || senha.length > 200) return false;
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(senha)));
  const hex = [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
  let diferenca = 0;
  for (let i = 0; i < HASH_SENHA.length; i++) diferenca |= hex.charCodeAt(i) ^ HASH_SENHA.charCodeAt(i);
  return diferenca === 0;
}

export async function onRequestPost({ request, env }) {
  if (!env.CANDIDATURAS) return json({ erro: 'armazenamento_nao_configurado' }, 503);
  if (!mesmaOrigem(request)) return json({ erro: 'origem_invalida' }, 403);

  const bruto = await request.text();
  if (bruto.length > 4000) return json({ erro: 'muito_grande' }, 413);
  let corpo;
  try { corpo = JSON.parse(bruto); } catch { return json({ erro: 'json_invalido' }, 400); }
  if (!corpo || typeof corpo !== 'object') return json({ erro: 'json_invalido' }, 400);

  // honeypot: humano não vê esse campo
  if (corpo.site_empresa) return json({ ok: true });

  const nome = texto(corpo.nome, 120);
  const email = texto(corpo.email, 160).toLowerCase();
  const whatsapp = texto(corpo.whatsapp, 30).replace(/\D/g, '').replace(/^55(?=\d{11}$)/, '');
  const material = texto(corpo.material, 60);
  const campos = [];
  if (!Object.hasOwn(MATERIAIS, material)) campos.push('material');
  if (!/\p{L}{2}/u.test(nome)) campos.push('nome');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) campos.push('email');
  if (!/^[1-9]{2}9\d{8}$/.test(whatsapp)) campos.push('whatsapp');
  if (corpo.consentimento !== true) campos.push('consentimento');
  if (campos.length) return json({ erro: 'campos_invalidos', campos }, 422);

  const agora = Date.now();
  // tempo invertido na chave: a listagem já sai da mais nova para a mais antiga
  const id = PREFIXO + String(9999999999999 - agora).padStart(13, '0') + ':' + crypto.randomUUID().slice(0, 8);
  const registro = { id, criado_em: new Date(agora).toISOString(), material, nome, email, whatsapp, consentimento: true };
  for (const u of UTM) registro[u] = texto(corpo[u], 200);

  await env.CANDIDATURAS.put(id, JSON.stringify(registro));
  return json({ ok: true });
}

export async function onRequestGet({ request, env }) {
  if (!(await autorizado(request))) return json({ erro: 'nao_autorizado' }, 401);
  if (!env.CANDIDATURAS) return json({ erro: 'armazenamento_nao_configurado' }, 503);

  const chaves = [];
  let cursor;
  do {
    const pagina = await env.CANDIDATURAS.list({ prefix: PREFIXO, cursor });
    chaves.push(...pagina.keys.map(k => k.name));
    cursor = pagina.list_complete ? undefined : pagina.cursor;
  } while (cursor);

  const itens = await Promise.all(chaves.map(k => env.CANDIDATURAS.get(k, 'json')));
  return json({ contatos: itens.filter(Boolean), materiais: MATERIAIS });
}

export async function onRequestDelete({ request, env }) {
  if (!(await autorizado(request))) return json({ erro: 'nao_autorizado' }, 401);
  if (!env.CANDIDATURAS) return json({ erro: 'armazenamento_nao_configurado' }, 503);

  let corpo;
  try { corpo = await request.json(); } catch { return json({ erro: 'json_invalido' }, 400); }
  const id = corpo && typeof corpo.id === 'string' ? corpo.id : '';
  // só apaga contato do guia: nenhuma outra chave do KV é alcançada
  if (!id.startsWith(PREFIXO)) return json({ erro: 'id_invalido' }, 400);
  await env.CANDIDATURAS.delete(id);
  return json({ ok: true });
}
