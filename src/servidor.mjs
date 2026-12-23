// Servidor da Granja em dia: login, permissões, gravação e histórico.
// Cada registro é uma linha em "docs": tipo (t), id, conteúdo (d) e versão (v), que só cresce.
const TABELAS = [
  "CREATE TABLE IF NOT EXISTS docs (t TEXT NOT NULL, id TEXT NOT NULL, d TEXT, v INTEGER NOT NULL, por TEXT, quando TEXT NOT NULL, PRIMARY KEY (t, id))",
  "CREATE UNIQUE INDEX IF NOT EXISTS docs_v ON docs (v)",
  "CREATE TABLE IF NOT EXISTS historico (n INTEGER PRIMARY KEY AUTOINCREMENT, quando TEXT NOT NULL, por TEXT, t TEXT NOT NULL, id TEXT NOT NULL, antes TEXT, depois TEXT)",
  "CREATE TABLE IF NOT EXISTS usuarios (usuario TEXT PRIMARY KEY, nome TEXT NOT NULL, papel TEXT NOT NULL, sal TEXT NOT NULL, prova TEXT NOT NULL, ativo INTEGER NOT NULL DEFAULT 1)",
  "CREATE TABLE IF NOT EXISTS sessoes (prova TEXT PRIMARY KEY, usuario TEXT NOT NULL, ate INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS tentativas (chave TEXT PRIMARY KEY, n INTEGER NOT NULL, ate INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS segredo (um INTEGER PRIMARY KEY CHECK (um = 1), s TEXT NOT NULL)",
];
const DIAS_SESSAO = 90, POR_PAGINA = 2000, MAX_OPS = 10;
const LISTAS = ["lotes", "cargas", "oco", "trat", "tar", "rac", "vis", "doc"];
// O funcionário lança o dia a dia. Preços, cargas, ração, lotes e documentos são só do dono.
const FUNC_GRAVA = ["dia", "oco", "trat", "tar", "vis"], FUNC_NAO_VE = ["cargas", "rac", "doc"];
const LOCAL = "(?:[AB][1-9]|C[12]|P[1-3])", DATA = "\\d{4}-\\d{2}-\\d{2}";
const ID = { dia: new RegExp(`^${LOCAL}_${DATA}$`), cfg: /^geral$/ }, ID_LISTA = /^[\w-]{1,40}$/;

class Falha extends Error { constructor(status, texto) { super(texto); this.status = status; } }
const falhar = (status, texto) => { throw new Falha(status, texto); };
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (t) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)));
const acaso = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const agora = () => Math.floor(Date.now() / 1000);
function igual(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
const responder = (x, status = 200, extra = {}) => new Response(typeof x === "string" ? x : JSON.stringify(x), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", ...extra } });

let preparado;
const preparar = (db) => (preparado ??= db.batch([...TABELAS.map((x) => db.prepare(x)), db.prepare("INSERT OR IGNORE INTO segredo (um, s) VALUES (1, ?)").bind(acaso(32))]).catch((e) => { preparado = null; throw e; }));

async function corpo(req) {
  const o = req.headers.get("origin");
  if (o && o !== new URL(req.url).origin) falhar(403, "Pedido de outro site.");
  if (!(req.headers.get("content-type") || "").startsWith("application/json")) falhar(415, "Formato errado.");
  const t = await req.text();
  if (t.length > 200000) falhar(413, "Dados grandes demais.");
  try { const x = JSON.parse(t); if (x && typeof x === "object") return x; } catch { }
  falhar(400, "Dados inválidos.");
}

// ---------- Contas ----------
// A senha nunca sai do aparelho. Ele manda uma chave derivada dela (PBKDF2), e o servidor guarda só o resumo dessa chave.
const limpaUsuario = (x) => { const u = String(x ?? "").trim().toLowerCase(); if (!/^[a-z0-9._-]{3,30}$/.test(u)) falhar(400, "O usuário precisa ter de 3 a 30 letras ou números, sem espaço nem acento."); return u; };
function lerConta(b) {
  const nome = String(b.nome ?? "").trim().slice(0, 60);
  if (!nome) falhar(400, "Escreva o nome.");
  return { usuario: limpaUsuario(b.usuario), nome };
}
function lerChave(b) { if (!/^[0-9a-f]{32}$/.test(b.sal) || !/^[0-9a-f]{64}$/.test(b.chave)) falhar(400, "Senha inválida."); return b; }
async function abrirSessao(db, usuario) {
  const s = acaso(32);
  await db.batch([db.prepare("DELETE FROM sessoes WHERE ate < ?").bind(agora()), db.prepare("INSERT INTO sessoes VALUES (?, ?, ?)").bind(await sha(s), usuario, agora() + DIAS_SESSAO * 86400)]);
  return { "set-cookie": `sessao=${s}; Path=/; Max-Age=${DIAS_SESSAO * 86400}; HttpOnly; Secure; SameSite=Strict` };
}
const cookie = (req) => /(?:^|;\s*)sessao=([0-9a-f]{64})/.exec(req.headers.get("cookie") || "")?.[1];
async function quem(req, db) {
  const s = cookie(req);
  return s ? db.prepare("SELECT u.usuario, u.nome, u.papel FROM sessoes s JOIN usuarios u ON u.usuario = s.usuario WHERE s.prova = ? AND s.ate > ? AND u.ativo = 1").bind(await sha(s), agora()).first() : null;
}
const temGente = async (db) => !!(await db.prepare("SELECT 1 FROM usuarios LIMIT 1").first());

// Trava por 15 minutos depois de muitos erros, por usuário no mesmo endereço e por endereço.
async function conferirTrava(db, chaves) {
  const r = await db.batch(chaves.map(([k]) => db.prepare("SELECT n FROM tentativas WHERE chave = ? AND ate > ?").bind(k, agora())));
  if (r.some((x, i) => (x.results[0]?.n || 0) >= chaves[i][1])) falhar(429, "Muitas tentativas. Espere 15 minutos.");
}
const contarErro = (db, chaves) => db.batch([db.prepare("DELETE FROM tentativas WHERE ate < ?").bind(agora()), ...chaves.map(([k]) => db.prepare("INSERT INTO tentativas VALUES (?, 1, ?) ON CONFLICT (chave) DO UPDATE SET n = n + 1").bind(k, agora() + 900))]);

// ---------- Dados ----------
function lerOp(o, eu) {
  const lista = LISTAS.includes(o?.t);
  if (!lista && !Object.hasOwn(ID, String(o?.t))) falhar(400, "Tipo desconhecido.");
  if (eu.papel !== "dono" && !FUNC_GRAVA.includes(o.t)) falhar(403, "Só o dono pode mudar isso.");
  if (typeof o.id !== "string" || !(lista ? ID_LISTA : ID[o.t]).test(o.id)) falhar(400, "Registro inválido.");
  if (o.d === null) return { t: o.t, id: o.id, d: null };
  if (typeof o.d !== "object" || Array.isArray(o.d)) falhar(400, "Registro inválido.");
  const { por: _, ...d } = o.d, s = JSON.stringify(d);
  if (s.length > 8000) falhar(413, "Registro grande demais.");
  return { t: o.t, id: o.id, d: s };
}
async function gravar(db, eu, ops) {
  if (!Array.isArray(ops) || !ops.length || ops.length > MAX_OPS) falhar(400, "Quantidade de registros inválida.");
  const quando = new Date().toISOString();
  await db.batch(ops.map((o) => lerOp(o, eu)).flatMap(({ t, id, d }) => [
    db.prepare("INSERT INTO historico (quando, por, t, id, antes, depois) SELECT ?1, ?2, ?3, ?4, (SELECT d FROM docs WHERE t = ?3 AND id = ?4), ?5").bind(quando, eu.nome, t, id, d),
    db.prepare("INSERT INTO docs (t, id, d, v, por, quando) SELECT ?1, ?2, ?3, COALESCE(MAX(v), 0) + 1, ?4, ?5 FROM docs WHERE true ON CONFLICT (t, id) DO UPDATE SET d = excluded.d, v = excluded.v, por = excluded.por, quando = excluded.quando").bind(t, id, d, eu.nome, quando),
  ]));
}
async function ler(db, eu, desde) {
  const { results: r } = await db.prepare("SELECT t, id, d, v, por FROM docs WHERE v > ? ORDER BY v LIMIT ?").bind(desde, POR_PAGINA).all(), partes = [];
  for (const x of r) {
    let d = x.d;
    if (eu.papel !== "dono") {
      if (FUNC_NAO_VE.includes(x.t)) continue;
      if (x.t === "cfg" && d) { const { limites, contato } = JSON.parse(d); d = JSON.stringify({ limites, contato }); }
    }
    partes.push(`{"t":"${x.t}","id":"${x.id}","por":${JSON.stringify(x.por)},"d":${d ?? "null"}}`);
  }
  return `{"v":${r.at(-1)?.v ?? desde},"mais":${r.length === POR_PAGINA},"docs":[${partes.join(",")}]}`;
}

// ---------- Rotas ----------
async function api(req, env) {
  const db = env.DB, url = new URL(req.url), rota = `${req.method} ${url.pathname.slice(5)}`;
  await preparar(db);

  if (rota === "GET eu") { const eu = await quem(req, db); return eu ? responder(eu) : responder({ novo: !(await temGente(db)) }, 401); }
  if (rota === "POST comecar") {
    const b = lerChave(await corpo(req)), c = lerConta(b);
    // A primeira conta é a do dono. Depois dela, esta porta fica fechada.
    const r = await db.prepare("INSERT INTO usuarios SELECT ?, ?, 'dono', ?, ?, 1 WHERE NOT EXISTS (SELECT 1 FROM usuarios)").bind(c.usuario, c.nome, b.sal, await sha(b.chave)).run();
    if (!r.meta.changes) falhar(403, "A granja já tem dono. Entre com a sua conta.");
    return responder({ ...c, papel: "dono" }, 200, await abrirSessao(db, c.usuario));
  }
  if (rota === "POST sal") {
    const u = limpaUsuario((await corpo(req)).usuario), x = await db.prepare("SELECT sal FROM usuarios WHERE usuario = ?").bind(u).first();
    // Usuário que não existe recebe um sal inventado, sempre o mesmo, para não revelar quem tem conta.
    return responder({ sal: x?.sal ?? (await sha((await db.prepare("SELECT s FROM segredo").first()).s + u)).slice(0, 32) });
  }
  if (rota === "POST entrar") {
    const b = await corpo(req), u = limpaUsuario(b.usuario), ip = req.headers.get("cf-connecting-ip") || "local", chaves = [[`u:${u}:${ip}`, 8], [`ip:${ip}`, 40]];
    await conferirTrava(db, chaves);
    const x = await db.prepare("SELECT * FROM usuarios WHERE usuario = ? AND ativo = 1").bind(u).first(), p = await sha(String(b.chave ?? ""));
    if (!igual(p, x?.prova ?? "0".repeat(64)) || !x) { await contarErro(db, chaves); falhar(403, "Usuário ou senha errados."); }
    await db.prepare("DELETE FROM tentativas WHERE chave = ?").bind(chaves[0][0]).run();
    return responder({ usuario: x.usuario, nome: x.nome, papel: x.papel }, 200, await abrirSessao(db, u));
  }

  const eu = await quem(req, db);
  if (!eu) falhar(401, "Entre de novo.");
  if (rota === "GET dados") { const d = Number(url.searchParams.get("desde") || 0); if (!Number.isSafeInteger(d) || d < 0) falhar(400, "Versão inválida."); return responder(await ler(db, eu, d)); }
  if (rota === "POST gravar") { await gravar(db, eu, (await corpo(req)).ops); return responder({ ok: true }); }
  if (rota === "POST sair") { await corpo(req); await db.prepare("DELETE FROM sessoes WHERE prova = ?").bind(await sha(cookie(req))).run(); return responder({ ok: true }, 200, { "set-cookie": "sessao=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict" }); }
  if (rota === "POST senha") {
    const b = lerChave(await corpo(req)), x = await db.prepare("SELECT prova FROM usuarios WHERE usuario = ?").bind(eu.usuario).first();
    if (!igual(await sha(String(b.atual ?? "")), x.prova)) falhar(403, "A senha atual está errada.");
    await db.batch([db.prepare("UPDATE usuarios SET sal = ?, prova = ? WHERE usuario = ?").bind(b.sal, await sha(b.chave), eu.usuario), db.prepare("DELETE FROM sessoes WHERE usuario = ? AND prova <> ?").bind(eu.usuario, await sha(cookie(req)))]);
    return responder({ ok: true });
  }

  if (eu.papel !== "dono") falhar(403, "Só o dono pode fazer isso.");
  if (rota === "GET usuarios") return responder((await db.prepare("SELECT usuario, nome, papel, ativo FROM usuarios ORDER BY ativo DESC, nome").all()).results);
  if (rota === "POST usuarios") {
    const b = lerChave(await corpo(req)), c = lerConta(b), papel = b.papel === "dono" ? "dono" : "funcionario";
    const r = await db.prepare("INSERT OR IGNORE INTO usuarios VALUES (?, ?, ?, ?, ?, 1)").bind(c.usuario, c.nome, papel, b.sal, await sha(b.chave)).run();
    if (!r.meta.changes) falhar(409, "Já existe uma pessoa com esse usuário.");
    return responder({ ok: true });
  }
  if (rota === "POST pessoa") {
    const b = await corpo(req), u = limpaUsuario(b.usuario);
    if (u === eu.usuario) falhar(400, "Para mudar a sua senha, use Trocar minha senha.");
    const mudar = [];
    if (b.chave) { lerChave(b); mudar.push(db.prepare("UPDATE usuarios SET sal = ?, prova = ? WHERE usuario = ?").bind(b.sal, await sha(b.chave), u)); }
    if (typeof b.ativo === "boolean") mudar.push(db.prepare("UPDATE usuarios SET ativo = ? WHERE usuario = ?").bind(b.ativo ? 1 : 0, u));
    if (!mudar.length) falhar(400, "Nada para mudar.");
    await db.batch([...mudar, db.prepare("DELETE FROM sessoes WHERE usuario = ?").bind(u)]);
    return responder({ ok: true });
  }
  if (rota === "GET historico") return responder((await db.prepare("SELECT quando, por, t, id, antes, depois FROM historico ORDER BY n DESC LIMIT 200").all()).results);
  falhar(404, "Não existe.");
}

export default {
  async fetch(req, env) {
    if (!new URL(req.url).pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    try { return await api(req, env); }
    catch (e) {
      if (e instanceof Falha) return responder({ erro: e.message }, e.status);
      console.error(e); return responder({ erro: "O servidor falhou. Tente de novo." }, 500);
    }
  },
};
