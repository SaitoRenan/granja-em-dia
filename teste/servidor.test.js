// Testa o servidor de verdade. Antes: npx wrangler dev, com o banco vazio.
const test = require("node:test"), a = require("node:assert/strict");
const U = process.env.URL_TESTE || "http://localhost:8787", hx = (c, n = 64) => c.repeat(n), sal = hx("a", 32);
const pedir = async (rota, dados, s, extra = {}) => { const r = await fetch(`${U}/api/${rota}`, { method: dados ? "POST" : "GET", headers: { ...(dados && { "content-type": "application/json" }), ...(s && { cookie: s }), ...extra }, body: dados && JSON.stringify(dados) }); return { s: r.status, x: await r.json(), c: r.headers.get("set-cookie")?.split(";")[0], h: r.headers }; };
let dono, func;
test("ninguém entra sem conta, e só a primeira pessoa vira dona", async () => {
  a.deepEqual((await pedir("eu")).x, { novo: true });
  for (const r of ["dados", "usuarios", "historico"]) a.equal((await pedir(r)).s, 401);
  a.equal((await pedir("gravar", { ops: [{ t: "tar", id: "t1", d: {} }] })).s, 401);
  const r = await pedir("comecar", { nome: "Dono", usuario: "dono", sal, chave: hx("1") }); a.equal(r.s, 200); dono = r.c;
  a.match(r.h.get("set-cookie"), /HttpOnly; Secure; SameSite=Strict/);
  a.equal((await pedir("comecar", { nome: "Outro", usuario: "outro", sal, chave: hx("2") })).s, 403);
  a.deepEqual((await pedir("eu")).x, { novo: false }); a.equal((await pedir("eu", null, dono)).x.papel, "dono");
});
test("grava, lê só o que mudou e guarda o histórico", async () => {
  const g = (ops, s = dono) => pedir("gravar", { ops }, s);
  a.equal((await g([{ t: "dia", id: "B4_2026-12-22", d: { ovos: 100, por: "mentira" } }, { t: "lotes", id: "x1", d: { local: "B4", aves: 3000 } }, { t: "cfg", id: "geral", d: { precoCaixa: 190, limites: { queda: 3 }, contato: { nome: "Dono" } } }])).s, 200);
  let r = (await pedir("dados", null, dono)).x; a.equal(r.docs.length, 3); a.deepEqual(r.docs[0], { t: "dia", id: "B4_2026-12-22", por: "Dono", d: { ovos: 100 } });
  await g([{ t: "dia", id: "B4_2026-12-22", d: { ovos: 90 } }]); const r2 = (await pedir("dados?desde=" + r.v, null, dono)).x; a.equal(r2.docs.length, 1); a.equal(r2.docs[0].d.ovos, 90);
  await g([{ t: "dia", id: "B4_2026-12-22", d: null }]); a.equal((await pedir("dados?desde=" + r2.v, null, dono)).x.docs[0].d, null);
  const h = (await pedir("historico", null, dono)).x; a.equal(h.length, 5); a.deepEqual([h[0].antes, h[0].depois, h[0].por], ['{"ovos":90}', null, "Dono"]);
});
test("recusa registro torto e não grava pela metade", async () => {
  const ruim = async (op, s = 400) => a.equal((await pedir("gravar", { ops: [{ t: "tar", id: "t5", d: { titulo: "x" } }, op] }, dono)).s, s);
  await ruim({ t: "usuarios", id: "x", d: {} }); await ruim({ t: "dia", id: "Z9_2026-12-22", d: {} }); await ruim({ t: "oco", id: "a b", d: {} }); await ruim({ t: "oco", id: "a", d: [] }); await ruim({ t: "emb", id: "2026-12-05", d: {} }); await ruim({ t: "toString", id: "a", d: {} }); await ruim({ t: "oco", id: "a", d: { x: "y".repeat(9000) } }, 413);
  a.equal((await pedir("gravar", { ops: Array(11).fill({ t: "tar", id: "t5", d: {} }) }, dono)).s, 400);
  a.ok(!(await pedir("dados", null, dono)).x.docs.some((d) => d.t === "tar"));
  a.equal((await pedir("gravar", { ops: [] }, dono, { origin: "https://site-ruim.com" })).s, 403);
});
test("funcionário lança, mas não vê dinheiro nem mexe no que é do dono", async () => {
  a.equal((await pedir("usuarios", { nome: "João", usuario: "Joao", papel: "funcionario", sal, chave: hx("3") }, dono)).s, 200);
  a.equal((await pedir("usuarios", { nome: "João 2", usuario: "joao", sal, chave: hx("4") }, dono)).s, 409);
  await pedir("gravar", { ops: [{ t: "cargas", id: "c1", d: { valor: 999 } }, { t: "rac", id: "r1", d: { valor: 888 } }, { t: "doc", id: "d1", d: { numero: "777" } }] }, dono);
  a.equal((await pedir("sal", { usuario: "joao" })).x.sal, sal);
  const r = await pedir("entrar", { usuario: "joao", chave: hx("3") }); a.equal(r.s, 200); func = r.c;
  a.equal((await pedir("gravar", { ops: [{ t: "dia", id: "A1_2026-12-22", d: { ovos: 10 } }] }, func)).s, 200);
  for (const t of ["lotes", "cargas", "rac", "doc"]) a.equal((await pedir("gravar", { ops: [{ t, id: "z", d: {} }] }, func)).s, 403);
  a.equal((await pedir("gravar", { ops: [{ t: "cfg", id: "geral", d: {} }] }, func)).s, 403);
  const t = JSON.stringify((await pedir("dados", null, func)).x); a.ok(!/999|888|777|precoCaixa|190/.test(t)); a.match(t, /limites/); a.match(t, /contato/);
  for (const x of ["usuarios", "historico"]) a.equal((await pedir(x, null, func)).s, 403);
  a.equal((await pedir("usuarios", { nome: "x", usuario: "xyz", papel: "dono", sal, chave: hx("5") }, func)).s, 403);
});
test("senha, acesso e trava", async () => {
  a.equal((await pedir("senha", { atual: hx("9"), sal, chave: hx("6") }, func)).s, 403);
  a.equal((await pedir("senha", { atual: hx("3"), sal, chave: hx("6") }, func)).s, 200); a.equal((await pedir("eu", null, func)).s, 200);
  await pedir("pessoa", { usuario: "joao", ativo: false }, dono); a.equal((await pedir("eu", null, func)).s, 401); a.equal((await pedir("entrar", { usuario: "joao", chave: hx("6") })).s, 403);
  await pedir("pessoa", { usuario: "joao", ativo: true }, dono);
  a.equal((await pedir("pessoa", { usuario: "dono", ativo: false }, dono)).s, 400);
  const f1 = (await pedir("sal", { usuario: "ninguem" })).x.sal; a.match(f1, /^[0-9a-f]{32}$/); a.equal((await pedir("sal", { usuario: "ninguem" })).x.sal, f1);
  let u; for (let i = 0; i < 9; i++) u = await pedir("entrar", { usuario: "joao", chave: hx("7") }); a.equal(u.s, 429); a.equal((await pedir("entrar", { usuario: "joao", chave: hx("6") })).s, 429);
  await pedir("sair", {}, dono); a.equal((await pedir("eu", null, dono)).s, 401);
});
