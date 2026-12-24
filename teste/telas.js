// Usa o sistema como uma pessoa, em dois aparelhos, no servidor local. Antes: npx wrangler dev, com o banco vazio.
const { chromium } = require(process.env.PLAYWRIGHT || "playwright"), a = require("assert"), fs = require("fs");
const U = "http://localhost:8787", FOTOS = process.env.FOTOS || "/tmp";
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ["--no-proxy-server"] }), er = [];
  const aparelho = async (w = 390) => { const c = await b.newContext({ viewport: { width: w, height: 844 }, locale: "pt-BR", timezoneId: "America/Manaus", acceptDownloads: true }), p = await c.newPage(); p.on("pageerror", (e) => er.push(e.stack)); p.on("console", (m) => { if (m.type() === "error" && !/401|403|ERR_INTERNET|ERR_FAILED|Failed to fetch/.test(m.text())) er.push(m.text()); }); return p; };
  const h1 = (p) => p.textContent("h1"), titulo = (p, r) => p.waitForFunction((s) => new RegExp(s).test(document.querySelector("h1")?.textContent), r), vai = async (p, h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(80); }, env = (p, t) => p.click(`button[type=submit]:has-text("${t}")`), nota = (p, r) => p.waitForFunction((s) => new RegExp(s).test(document.getElementById("nota").textContent), r);
  const larg = async (p, n) => a((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, n + " passou da largura");
  const d = await aparelho(); await d.goto(U);
  await titulo(d, "Criar a conta do dono"); await larg(d, "comecar"); await d.screenshot({ path: FOTOS + "/w-comecar.png" });
  await d.fill("#k-nome", "Renan"); await d.fill("#k-usuario", "renan"); await d.fill("#k-senha", "curta"); await env(d, "Criar"); await nota(d, "pelo menos 8"); await d.fill("#k-senha", "senha-teste-1"); await d.fill("#k-senha2", "senha-teste-2"); await env(d, "Criar"); await nota(d, "diferentes");
  await d.fill("#k-senha2", "senha-teste-1"); await env(d, "Criar"); await d.waitForSelector("text=Comece pelos lotes");
  await d.click("text=Cadastrar os lotes"); await d.waitForTimeout(80); for (const [l, n] of [["A1", 3500], ["A2", 3400], ["B4", 3000]]) await d.fill("#v-" + l, String(n)); await env(d, "Cadastrar os preenchidos"); await nota(d, "3 lotes");
  await vai(d, "ajustes"); await d.fill("#m-racao", "1,9"); await d.fill("#m-caixa", "190"); await env(d, "Salvar ajustes"); await nota(d, "Ajustes salvos");
  // Dono cria o funcionário
  await vai(d, "pessoas"); await d.waitForSelector("text=renan, dono"); await d.fill("#k-nome", "João"); await d.fill("#k-usuario", "Joao"); await d.fill("#k-novasenha", "galinha123"); await env(d, "Criar conta"); await d.waitForSelector("text=joao, funcionário"); await larg(d, "pessoas"); await d.screenshot({ path: FOTOS + "/w-pessoas.png", fullPage: true });
  // Funcionário em outro aparelho
  const f = await aparelho(360); await f.goto(U); await titulo(f, "Granja em dia"); await f.screenshot({ path: FOTOS + "/w-entrar.png" }); await f.fill("#k-usuario", "joao"); await f.fill("#k-senha", "errada-123"); await env(f, "Entrar"); await nota(f, "errados"); await f.fill("#k-senha", "galinha123"); await env(f, "Entrar"); await titulo(f, "nada lançado");
  for (const h of ["analise", "fiscalizacao", "relatorio", "ajustes", "lotes", "cargas", "pessoas", "racao", "historico"]) { await vai(f, h); a.match(await h1(f), /Hoje|nada lançado/, h); }
  await vai(f, "mais"); const m = await f.textContent("#tela"); a(!/Análise|Fiscalização|Ajustes|Excel|Pessoas/.test(m)); await larg(f, "mais"); await f.screenshot({ path: FOTOS + "/w-mais-func.png", fullPage: true });
  for (const h of ["ovos", "analise"]) a.equal(await f.isVisible(`#menu a[href="#${h}"]`), false);
  await vai(f, "folha"); await f.fill("#x-A1-sj", "0,5"); await env(f, "Salvar todos"); await nota(f, "comercial do A1"); await f.fill("#x-A1-cx", "8"); await f.fill("#x-A1-mo", "1"); await f.fill("#x-A1-ra", "380"); await env(f, "Salvar todos"); await nota(f, "1 lançado");
  // Aparece no aparelho do dono, com o nome de quem lançou
  await vai(d, "g-A1"); await d.evaluate(() => Dados.buscar()); await d.waitForSelector("text=lançado por João"); await d.screenshot({ path: FOTOS + "/w-gal.png", fullPage: true });
  // Sem internet: abre, lança, fecha, abre e sobe depois
  await f.waitForFunction(() => navigator.serviceWorker.controller); await f.reload(); await titulo(f, "."); await f.waitForTimeout(500);
  await f.context().setOffline(true); await f.reload(); await f.waitForFunction(() => window.Dados?.eu); await vai(f, "lancar"); await f.click("#m-B4"); await f.fill("#caixas", "7"); await env(f, "Salvar e ir"); await f.waitForSelector("text=1 registro(s) guardados"); await f.reload(); await f.waitForSelector("text=1 registro(s) guardados");
  await vai(f, "mais"); await f.click("text=Sair"); a(await f.isVisible("text=Toque de novo para perder"));
  await f.context().setOffline(false); await f.waitForFunction(() => Dados.naFila() === 0); await f.waitForFunction(() => getComputedStyle(document.getElementById("faixa")).display === "none");
  await vai(d, "g-B4"); await d.evaluate(() => Dados.buscar()); await d.waitForSelector("text=/^7 caixas/");
  // Os dois mexem em galinheiros diferentes do mesmo dia sem apagar um ao outro
  await vai(d, "g-A1"); await d.waitForSelector("text=/^8,5 caixas/"); await d.click("text=Corrigir o dia"); await d.waitForTimeout(80); await d.fill("#mortas", "3"); await env(d, "Salvar e ir"); await nota(d, "A1 salvo"); await d.waitForFunction(() => Dados.naFila() === 0);
  await vai(d, "historico"); await d.waitForSelector("text=mortas: 1 → 3"); await larg(d, "historico"); await d.screenshot({ path: FOTOS + "/w-historico.png", fullPage: true });
  // Estoque: conta, colhe e sai na carga
  await vai(d, "ovos"); await d.fill("#w-comercial", "10"); await env(d, "Salvar contagem"); await nota(d, "Contagem salva"); a.match(await d.textContent(".nums"), /25 caixas.*0,5 caixas/); await larg(d, "ovos");
  await vai(d, "cargas"); await d.fill("#c-cidade", "Cacoal"); await d.fill("#c-comercial", "4"); await d.fill("#c-valor", "800"); await env(d, "Registrar carga"); await titulo(d, "800,00 a receber"); await vai(d, "ovos"); a.match(await d.textContent(".nums"), /21 caixas/); await d.screenshot({ path: FOTOS + "/w-ovos.png", fullPage: true });
  await vai(d, "racao"); await d.fill("#r-kg", "1000"); a.equal(await d.inputValue("#r-forn"), "Nossa fábrica"); await env(d, "Registrar entrada"); await nota(d, "Entrada registrada");
  // Chamado: o funcionário abre, cuida e fecha; o dono vê o que resolveu. O contato aparece para os dois.
  await vai(d, "ajustes"); await d.fill("#m-cnome", "Dono"); await d.fill("#m-ctel", "+55 69 0000-0000"); await env(d, "Salvar ajustes"); await d.waitForFunction(() => Dados.naFila() === 0);
  await vai(f, "chamados"); await f.evaluate(() => Dados.buscar()); await f.waitForSelector("text=Falar com Dono"); await f.click("text=Novo chamado"); await f.check("#o-tipo-2"); await f.fill("#o-texto", "Sem água no fundo"); await env(f, "Abrir chamado"); await nota(f, "Chamado aberto"); await f.click("text=Vou cuidar"); await f.waitForSelector("text=Em andamento com João"); await f.click('button:text-is("Resolvido")'); await f.fill("#z-solucao", "Filtro limpo"); await env(f, "Fechar chamado"); await titulo(f, "Nenhum chamado"); await f.click("text=Novo chamado"); await f.check("#o-tipo-2"); await f.waitForSelector("text=/o que resolveu.*Filtro limpo/"); await larg(f, "chamados"); await f.waitForFunction(() => Dados.naFila() === 0);
  await vai(d, "chamados"); await d.evaluate(() => Dados.buscar()); await d.click("summary"); await d.waitForSelector("text=Solução: Filtro limpo");
  // Fiscalização: guarda um documento vencendo e ele aparece no aviso
  await vai(d, "fiscalizacao"); await d.click("text=Responsável técnico (ART)"); await d.fill("#d-vence", await d.evaluate(() => Granja.somaDias(Granja.iso(new Date()), 10))); await env(d, "Guardar"); await titulo(d, "1 documento para renovar"); await d.waitForFunction(() => Dados.naFila() === 0); a(!/Responsável técnico/.test(await f.evaluate(() => fetch("/api/dados").then((r) => r.text()))));
  a.match(decodeURIComponent(await d.getAttribute("#tela a[href*='wa.me']", "href")), /^https:\/\/wa\.me\/\?text=.*fiscalização/s);
  // Aparelho com a cópia guardada por uma versão anterior, sem uma das listas: precisa abrir
  await d.evaluate(async () => { const c = await caches.open("granja-dados"), x = await (await c.match("/copia-dos-dados")).json(); delete x.base.doc; await c.put("/copia-dos-dados", new Response(JSON.stringify(x))); }); await d.reload(); await d.waitForFunction(() => window.Dados?.pronto && !Dados.tela && !/Abrindo/.test(document.getElementById("tela").textContent), null, { timeout: 8000 });
  // Arquivos e foto
  await vai(d, "mais"); await d.screenshot({ path: FOTOS + "/w-mais.png", fullPage: true }); let [x] = await Promise.all([d.waitForEvent("download"), d.click("text=Baixar em Excel")]); a.match(x.suggestedFilename(), /^granja-.*xlsx$/); a.equal(fs.readFileSync(await x.path()).subarray(0, 2).toString(), "PK");
  await vai(d, "foto"); [x] = await Promise.all([d.waitForEvent("download"), d.click("text=Baixar foto")]); await x.saveAs(FOTOS + "/w-foto.png");
  // Exemplo não sobe nada
  const antes = await d.evaluate(() => fetch("/api/dados").then((r) => r.text())); await vai(d, "mais"); await d.click("text=Ver com dados de exemplo"); await d.waitForTimeout(150);
  for (const [w, cor] of [[360, "dark"], [1280, "light"]]) { await d.setViewportSize({ width: w, height: 850 }); await d.emulateMedia({ colorScheme: cor }); for (const h of ["hoje", "g-B4", "lancar", "folha", "problemas", "tratamentos", "tarefas", "ovos", "cargas", "mais", "analise", "fiscalizacao", "lotes", "racao", "visitas", "ajustes", "foto"]) { await vai(d, h); await larg(d, w + h); } }
  await vai(d, "problemas"); await d.click('button:text-is("Resolvido")'); await d.fill("#z-solucao", "Trocado"); await env(d, "Fechar chamado"); await nota(d, "Chamado fechado"); await d.click("text=Sair do exemplo"); await d.waitForTimeout(200); a.equal(await d.evaluate(() => fetch("/api/dados").then((r) => r.text())), antes); await vai(d, "hoje"); await d.screenshot({ path: FOTOS + "/w-hoje.png", fullPage: true });
  // Trocar senha, tirar acesso, sair
  await vai(d, "senha"); await d.fill("#k-atual", "senha-teste-1"); await d.fill("#k-senha", "senha-nova-22"); await d.fill("#k-senha2", "senha-nova-22"); await env(d, "Trocar"); await nota(d, "Senha trocada");
  await vai(d, "pessoas"); await d.waitForSelector("text=Tirar o acesso"); await d.click("text=Tirar o acesso"); await d.click("text=Toque de novo para tirar"); await d.waitForSelector("text=João (sem acesso)"); await f.evaluate(() => Dados.buscar()); await f.waitForSelector("text=Entre de novo"); a.equal(await f.isVisible("#menu"), false);
  await vai(d, "mais"); await d.click('button:text-is("Sair")'); await d.waitForSelector("#k-senha"); await d.fill("#k-usuario", "renan"); await d.fill("#k-senha", "senha-nova-22"); await env(d, "Entrar"); await titulo(d, "Hoje"); a.equal((await d.context().cookies())[0].httpOnly, true);
  console.log("erros:", er); a(!er.length); await b.close(); console.log("TELAS OK");
})().catch((e) => { console.error(e); process.exit(1); });
