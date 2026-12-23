// Liga as telas aos dados: navegação, formulários e botões.
{
const G = Granja, D = Dados, T = Telas, { est, hoje, esc } = T, { fmt } = G;
const $ = (id) => document.getElementById(id);
let sujo = false; // há algo digitado e ainda não salvo

const ANTIGOS = { problemas: "chamados", relatorio: "analise" }; // endereços da primeira versão
const endereco = () => { const x = location.hash.slice(1), h = ANTIGOS[x] || x; return T.mapa[h] || (h.startsWith("g-") && G.LOCAIS.includes(h.slice(2))) ? T.soDono.includes(h) && !T.dono() ? "hoje" : h : "hoje"; };
function ir(h) { if (location.hash.slice(1) === h) { desenhar(); scrollTo(0, 0); } else location.hash = h; }

function desenhar() {
  document.body.classList.toggle("fora", !!D.tela && !D.demo);
  if (D.tela && !D.demo) { $("tela").innerHTML = T.contas[D.tela](); sujo = false; situacao(); return; }
  const h = endereco(), foco = document.activeElement?.id;
  for (const a of document.querySelectorAll("#menu [data-dono]")) a.hidden = !T.dono();
  $("tela").innerHTML = h.startsWith("g-") ? T.telaGalinheiro(h.slice(2)) : T.mapa[h][0]();
  const menu = h.startsWith("g-") ? "hoje" : T.mapa[h][1];
  for (const a of document.querySelectorAll("#menu a")) a.hash === "#" + menu ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
  sujo = false; situacao(); T.graficos(); fazerFoto();
  if (foco) $(foco)?.focus({ preventScroll: true });
}
// A foto começa a ser feita antes do toque; os botões esperam ela terminar.
let foto = null;
function fazerFoto() {
  const c = $("foto"); if (!c) return;
  foto = Foto.fazer(c, D.S, { locais: est.fotoLocais, dias: est.fotoDias, fim: T.diaDoPainel(), dinheiro: est.fotoDinheiro, hoje: hoje(), demo: D.demo });
}
const nomeFoto = () => `granja-${est.fotoLocais.length && est.fotoLocais.length < 5 ? est.fotoLocais.join("-") + "-" : ""}${T.diaDoPainel()}.png`;
function situacao() {
  const f = $("faixa"), n = D.naFila(), sair = document.createElement("button");
  const t = D.demo ? "Dados de exemplo, inventados. Nada aqui é gravado."
    : D.recusado ? `${n} registro(s) não foram aceitos: ${D.recusado}`
      : n ? `${n} registro(s) guardados neste aparelho, esperando internet.` : D.erro;
  f.style.display = t ? "flex" : "none"; f.className = D.recusado && !D.demo ? "ruim" : ""; f.replaceChildren(t);
  if (D.recusado && !D.demo) { sair.textContent = "Descartar"; sair.dataset.a = "descartar"; f.append(sair); }
  if (D.demo) { sair.textContent = "Sair do exemplo"; sair.dataset.a = "sairDemo"; f.append(sair); }
}
D.situacao = situacao;
D.mudou = (troca) => { if (sujo && !troca) situacao(); else desenhar(); }; // troca: entrou ou saiu da conta

let tempoNota;
function nota(texto, desfazer, rotulo = "Desfazer") {
  const n = $("nota"); n.replaceChildren(texto); n.style.display = "flex";
  if (desfazer) { const b = document.createElement("button"); b.textContent = rotulo; b.onclick = () => { desfazer(); n.style.display = "none"; desenhar(); }; n.append(b); }
  clearTimeout(tempoNota); tempoNota = setTimeout(() => { n.style.display = "none"; }, desfazer ? 9000 : 4000);
}

// ---------- Leitura dos campos ----------
class Erro extends Error { }
function ler(id, rotulo, { inteiro = false, max = 1e7, min = 0 } = {}) {
  if (!$(id)) return null;
  const n = G.numero($(id).value);
  if (Number.isNaN(n) || (n != null && (n > max || n < min)) || (inteiro && n != null && !Number.isInteger(n))) { $(id).focus(); throw new Erro(`Confira "${rotulo}": use só números${inteiro ? " inteiros" : ""}${n > max ? ` até ${fmt(max)}` : ""}.`); }
  return n;
}
const I = { inteiro: true };
function lerTipos(pre) {
  const o = {};
  for (const t of G.TIPOS) o[t.id] = Math.round((ler(`${pre}-${t.id}`, t.nome, { max: 1e5 }) || 0) * 360);
  return o;
}
// Junta os dois montes. ovos é o total do dia; sujos é a parte que não vai para a venda.
function juntarOvos(d, comercial, sujos, onde = "") {
  if (sujos && comercial == null) throw new Erro(`Preencha também as caixas de comercial${onde}. Se não houve, escreva 0.`);
  if (comercial == null) return;
  d.ovos = Math.round(comercial * 360) + Math.round((sujos || 0) * 360);
  if (sujos != null) d.sujos = Math.round(sujos * 360);
}
function lerDia() {
  const d = {}, p = est.lancarLocal[0] === "P";
  if (!p) {
juntarOvos(d, ler("caixas", "Comercial", { max: 100 }), ler("s-caixas", "Sujos", { max: 100 }));
  }
  d.mortas = ler("mortas", "Aves mortas", I); d.retiradas = ler("retiradas", "Aves retiradas", I);
  d.racao = ler("racao", "Ração"); d.agua = ler("agua", "Água");
  d.tmax = ler("tmax", "Temperatura máxima", { max: 60 }); d.tmin = ler("tmin", "Temperatura mínima", { max: 60 }); d.pesoOvo = ler("pesoOvo", "Peso do ovo", { max: 120 });
  if (d.tmax != null && d.tmin != null && d.tmin > d.tmax) throw new Erro("A temperatura mínima está maior que a máxima.");
  d.obs = $("obs").value.trim() || null;
  return Object.fromEntries(Object.entries(d).filter(([, v]) => v != null));
}
// Procura número que não pode estar certo, para pegar erro de digitação.
function estranho(d, aves, local) {
  if (d.ovos > aves * 1.02 + G.degrau(d)) return `São ${fmt(d.ovos)} ovos para ${fmt(aves)} aves, mais de um por ave.`;
  if ((d.mortas || 0) + (d.retiradas || 0) > aves) return `Saíram mais aves do que as ${fmt(aves)} que havia.`;
  if (d.mortas > Math.max(20, aves * 0.02)) return `${fmt(d.mortas)} aves mortas em um dia é muito.`;
  const g = (d.racao * 1000) / aves;
  if (local[0] !== "P" && (g > 180 || g < 40)) return `A ração dá ${fmt(g)} g por ave, fora do comum.`;
  return "";
}
function conta() {
  const n = (id) => { const v = $(id) ? G.numero($(id).value) : null; return Number.isFinite(v) ? v : 0; }, cx = n("caixas") + n("s-caixas"), aves = G.calcular(D.S, est.lancarLocal, est.lancarDia).aves, p = [];
  if (cx) p.push(`<b>${fmt(cx, cx % 1 ? 1 : 0)} caixas</b>, ${fmt(Math.round(cx * 360))} ovos.`);
  if (n("racao")) p.push(`Ração: ${fmt((n("racao") * 1000) / aves)} g por ave.`);
  $("conta").className = "caixa"; $("conta").innerHTML = p.join(" ") || "Preencha os campos para ver o total.";
}

// ---------- Eventos ----------
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.type === "date" && ["painel-dia", "lancar-dia"].includes(t.id)) return;
  if (["periodo", "medida", "foto-dias", "foto-l"].includes(t.name) || ["graf-local", "foto-din"].includes(t.id)) return;
  sujo = true; est.confirma = null;
  if (t.closest("#f-dia")) conta();
  if (t.name === "o-tipo") { $("o-aviso").hidden = t.value !== "Aves doentes"; $("o-antes").innerHTML = T.jaResolveu(t.value); }
});
document.addEventListener("change", (e) => {
  const { id, value: v, name } = e.target;
  if (name === "periodo") { est.periodo = Number(v); desenhar(); return; }
  if (name === "foto-dias") { est.fotoDias = Number(v); desenhar(); return; }
  if (name === "foto-l") { est.fotoLocais = !v ? [] : e.target.checked ? [...est.fotoLocais, v] : est.fotoLocais.filter((l) => l !== v); desenhar(); return; }
  if (id === "foto-din") { est.fotoDinheiro = e.target.checked; desenhar(); return; }
  if (name === "medida") { est.medida = v; desenhar(); return; }
  if (id === "graf-local") { est.grafLocal = v; desenhar(); return; }
  if (!v || v > hoje()) return;
  if (id === "painel-dia") { est.dia = v; desenhar(); }
  if (id === "lancar-dia") { est.lancarDia = v; desenhar(); }
});

const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const v = (id) => $(id).value.trim();
const exigir = (ok, texto) => { if (!ok) throw new Erro(texto); };
// Salva um item de lista, novo ou aberto para corrigir, e permite desfazer.
function salvarItem(t, d, texto) {
  const id = est.abrir || novoId(), { id: _, ...antes } = D.S[t].find((x) => x.id === id) || {}, existia = !!est.abrir;
  D.gravar({ t, id, d }); est.abrir = null; est.novoLocal = null; desenhar(); scrollTo(0, 0);
  nota(texto, () => D.gravar({ t, id, d: existia ? antes : null }));
}

const formularios = {
  "f-dia"() {
    const local = est.lancarLocal, dia = est.lancarDia, d = lerDia(), antes = G.registro(D.S, local, dia);
    exigir(Object.keys(d).length, "Preencha pelo menos um campo. Se não houve, escreva 0.");
    const x = estranho(d, G.calcular(D.S, local, dia).aves, local);
    if (x && est.confirma !== x) { est.confirma = x; $("conta").className = "caixa ruim"; $("conta").textContent = `${x} Confira. Se estiver certo, toque em Salvar de novo.`; return; }
    d.em = new Date().toISOString(); D.gravar({ t: "dia", local, dia, d });
    const ls = G.LOCAIS.filter((y) => G.loteEm(D.S, y, dia)), i = ls.indexOf(local);
    est.lancarLocal = [...ls.slice(i + 1), ...ls.slice(0, i)].find((y) => !G.registro(D.S, y, dia)) || null; est.confirma = null;
    desenhar(); scrollTo(0, 0); $("caixas")?.focus({ preventScroll: true });
    nota(`${local} salvo.`, () => { D.gravar({ t: "dia", local, dia, d: antes }); est.lancarLocal = local; est.lancarDia = dia; });
  },
  "f-folha"() {
    const dia = est.lancarDia, novos = [], duvidas = [];
    for (const l of G.LOCAIS) {
      if (!$(`x-${l}-mo`)) continue;
      const n = (k, r, o) => ler(`x-${l}-${k}`, `${l}, ${r}`, o), d = {};
      if (l[0] !== "P") juntarOvos(d, n("cx", "comercial", { max: 100 }), n("sj", "sujos", { max: 100 }), ` do ${l}`);
      d.mortas = n("mo", "mortas", I); d.racao = n("ra", "ração");
      for (const k in d) if (d[k] == null) delete d[k];
      if (!Object.keys(d).length) continue;
      const x = estranho(d, G.calcular(D.S, l, dia).aves, l); if (x) duvidas.push(`${l}: ${x}`);
      novos.push([l, d]);
    }
    exigir(novos.length, "Preencha pelo menos uma linha.");
    const q = duvidas.join(" "); if (q && est.confirma !== q) { est.confirma = q; $("conta").hidden = false; $("conta").className = "caixa ruim"; $("conta").textContent = `${q} Confira. Se estiver certo, toque em Salvar de novo.`; $("conta").scrollIntoView({ block: "center" }); return; }
    const em = new Date().toISOString(); for (const [local, d] of novos) D.gravar({ t: "dia", local, dia, d: { ...d, em } });
    est.confirma = null; desenhar(); scrollTo(0, 0);
    nota(`${novos.length} lançado${novos.length > 1 ? "s" : ""}.`, () => { for (const [local] of novos) D.gravar({ t: "dia", local, dia, d: null }); });
  },
  "f-oco"() {
    const tipo = document.querySelector("[name=o-tipo]:checked")?.value, x = D.S.oco.find((o) => o.id === est.abrir);
    exigir(tipo, "Escolha o que é."); exigir(v("o-data"), "Escolha o dia.");
    const d = { local: v("o-local"), tipo, texto: v("o-texto"), data: v("o-data"), urgencia: Number(v("o-urgencia")) };
    if (v("o-resp")) { d.resp = v("o-resp"); d.andamento = x?.andamento || hoje(); }
    if (x?.resolvido) { d.resolvido = x.resolvido; d.solucao = x.solucao || ""; }
    salvarItem("oco", d, x ? "Chamado corrigido." : "Chamado aberto.");
  },
  "f-resolver"() { const id = est.resolver, s = v("z-solucao"); est.resolver = null; mudarItem("oco", id, { resolvido: hoje(), ...(s && { solucao: s }) }, "Chamado fechado."); },
  "f-doc"() {
    const d = { nome: v("d-nome"), orgao: v("d-orgao"), numero: v("d-numero"), obs: v("d-obs"), ...(v("d-vence") && { vence: v("d-vence") }) };
    exigir(d.nome, "Escreva o nome do documento."); salvarItem("doc", d, "Documento guardado.");
  },
  "f-trat"() {
    const d = { tipo: v("t-tipo"), locais: G.LOCAIS.filter((l) => $("t-l-" + l).checked), produto: v("t-produto"), dose: v("t-dose"), lote: v("t-lote"), inicio: v("t-inicio"), fim: v("t-fim"), responsavel: v("t-resp") }, c = ler("t-carencia", "Carência", { inteiro: true, max: 365 });
    exigir(d.locais.length, "Marque onde foi aplicado."); exigir(d.produto, "Escreva o produto."); exigir(d.inicio && d.fim && d.inicio <= d.fim, "Confira o primeiro e o último dia.");
    exigir(c != null || !["Remédio", "Vermífugo", "Ácaro e piolho"].includes(d.tipo), "Escreva a carência que está na bula. Se não tem, escreva 0.");
    if (c != null) d.carencia = c;
    salvarItem("trat", d, "Tratamento registrado.");
  },
  "f-tar"() {
    const x = D.S.tar.find((t) => t.id === est.abrir), d = { titulo: v("a-titulo"), local: v("a-local"), data: v("a-data"), repete: ler("a-repete", "Repetir", { inteiro: true, max: 3650, min: 1 }) || 0 };
    exigir(d.titulo && d.data, "Escreva a tarefa e o dia."); if (x?.ultimo) d.ultimo = x.ultimo;
    salvarItem("tar", d, "Tarefa marcada.");
  },
  "f-ovos"() {
    const data = v("w-data"), antes = D.S.cfg; exigir(data, "Escolha o dia da contagem."); exigir(v("w-comercial"), "Escreva as caixas de comercial. Se não há, escreva 0.");
    D.gravar({ t: "cfg", d: { ...antes, ovosContados: { data, ...lerTipos("w") } } }); desenhar(); scrollTo(0, 0); nota("Contagem salva.", () => D.gravar({ t: "cfg", d: antes }));
  },
  "f-carga"() {
    const x = D.S.cargas.find((c) => c.id === est.abrir), d = { data: v("c-data"), cidade: v("c-cidade"), cliente: v("c-cliente"), caminhao: v("c-caminhao"), ...lerTipos("c"), valor: ler("c-valor", "Valor", { max: 1e8 }) || 0, pago: $("c-pago").checked, ...(v("c-nf") && { nf: v("c-nf") }), ...(v("c-vence") && { vence: v("c-vence") }) };
    if (d.pago) { if (!x?.pago) d.pagoEm = hoje(); else if (x.pagoEm) d.pagoEm = x.pagoEm; }
    exigir(d.data, "Escolha o dia da carga."); exigir(G.somaTipos(d), "Diga quantas caixas saíram.");
    salvarItem("cargas", d, "Carga salva.");
  },
  "f-rac"() {
    const d = { data: v("r-data"), kg: ler("r-kg", "Quantidade"), valor: ler("r-valor", "Valor", { max: 1e8 }) || 0, fornecedor: v("r-forn") };
    exigir(d.data && d.kg, "Escreva o dia e a quantidade."); salvarItem("rac", d, "Entrada registrada.");
  },
  "f-contagem"() {
    const kg = ler("q-kg", "Ração que havia"), data = v("q-data"), antes = D.S.cfg; exigir(kg != null && data, "Escreva o dia e a quantidade.");
    D.gravar({ t: "cfg", d: { ...antes, racaoInicial: { kg, data } } }); desenhar(); scrollTo(0, 0); nota("Contagem salva.", () => D.gravar({ t: "cfg", d: antes }));
  },
  "f-vis"() {
    const d = { data: v("i-data"), nome: v("i-nome"), placa: v("i-placa").toUpperCase(), origem: v("i-origem"), motivo: v("i-motivo"), aves: $("i-aves").checked, desinfetado: $("i-desinf").checked };
    exigir(d.data && d.nome, "Escreva o dia e quem entrou."); salvarItem("vis", d, "Entrada registrada.");
  },
  "f-lote"() {
    const l = est.loteLocal, y = D.S.lotes.find((z) => z.local === l && !z.fim), aves = ler("t-aves", "Quantas aves", { inteiro: true, max: 1e6 }), inicio = v("l-inicio"), nasc = v("l-nasc");
    exigir(aves, "Diga quantas aves há."); exigir(inicio, "Escolha desde quando contar."); exigir(!nasc || nasc <= inicio, "O nascimento precisa ser antes do começo da contagem.");
    exigir(!D.S.lotes.some((z) => z.local === l && z.fim >= inicio), "Este começo cai dentro do lote anterior. Use um dia depois do encerramento.");
    D.gravar({ t: "lotes", id: y?.id || novoId(), d: { local: l, aves, inicio, linhagem: v("l-linhagem"), ...(nasc && { nasc }) } }); est.loteLocal = null; desenhar(); scrollTo(0, 0); nota(`Lote do ${l} salvo.`);
  },
  "f-todos"() {
    const novos = G.LOCAIS.filter((l) => $("v-" + l)).map((l) => [l, ler("v-" + l, l, { inteiro: true, max: 1e6 })]).filter((x) => x[1]);
    exigir(novos.length, "Escreva o número de aves de pelo menos um.");
    for (const [l] of novos) exigir(!D.S.lotes.some((z) => z.local === l && z.fim >= hoje()), `O lote anterior do ${l} terminou hoje. Cadastre o novo amanhã.`);
    for (const [local, aves] of novos) D.gravar({ t: "lotes", id: novoId(), d: { local, aves, inicio: hoje(), linhagem: "outra" } });
    desenhar(); scrollTo(0, 0); nota(`${novos.length} lote${novos.length > 1 ? "s cadastrados" : " cadastrado"}.`);
  },
  "f-cfg"() {
    const limites = {};
    for (const [k, id, r] of [["queda", "m-queda", "Queda da produção"], ["mortalidade", "m-mortalidade", "Mortes no dia"], ["ruins", "m-ruins", "Ovos sujos"], ["racao", "m-variacao", "Mudança na ração"], ["agua", "m-agua", "Mudança na água"], ["calor", "m-calor", "Calor"], ["curva", "m-curva", "Produção abaixo do guia"]]) limites[k] = ler(id, r) || G.LIMITES[k];
    const antes = D.S.cfg; D.gravar({ t: "cfg", d: { ...antes, precoRacao: ler("m-racao", "Preço da ração"), precoCaixa: ler("m-caixa", "Preço da caixa"), precoSujo: ler("m-sujo", "Preço da caixa de sujos"), limites, contato: { nome: v("m-cnome"), tel: v("m-ctel"), email: v("m-cemail") } } }); desenhar(); nota("Ajustes salvos.", () => D.gravar({ t: "cfg", d: antes }));
  },
};
// Formulários que falam na hora com o servidor.
const LONGA = 8;
function senhaNova(id = "k-senha") { const s = $(id).value; exigir(s.length >= LONGA, `A senha precisa ter pelo menos ${LONGA} letras ou números.`); if ($(id + "2")) exigir(s === $(id + "2").value, "As duas senhas estão diferentes."); return s; }
const naHora = {
  "f-entrar": async () => { exigir(v("k-usuario") && $("k-senha").value, "Escreva o usuário e a senha."); await D.entrar(v("k-usuario").toLowerCase(), $("k-senha").value); scrollTo(0, 0); },
  "f-comecar": async () => { exigir(v("k-nome"), "Escreva o seu nome."); await D.comecar(v("k-nome"), v("k-usuario").toLowerCase(), senhaNova()); scrollTo(0, 0); },
  "f-senha": async () => { const s = senhaNova(); await D.pedir("senha", { atual: await D.chaveDe(D.eu.usuario, $("k-atual").value), ...(await D.novaSenha(s)) }); sujo = false; ir("mais"); nota("Senha trocada. Os outros aparelhos vão pedir a senha nova."); },
  "f-pessoa": async () => { const nome = v("k-nome"); exigir(nome, "Escreva o nome."); await D.pedir("usuarios", { nome, usuario: v("k-usuario").toLowerCase(), papel: v("k-papel"), ...(await D.novaSenha(senhaNova("k-novasenha"))) }); await abrirPessoas(); nota(`Conta de ${nome} criada.`); },
  "f-novasenha": async () => { const usuario = est.senhaDe; await D.pedir("pessoa", { usuario, ...(await D.novaSenha(senhaNova())) }); est.senhaDe = null; await abrirPessoas(); nota("Senha nova salva. Passe para a pessoa."); },
};
async function comServidor(b, faz) {
  if (b) b.disabled = true;
  try { await faz(); }
  catch (x) { nota(x instanceof Erro || x.status ? x.message : "Sem internet. Tente de novo quando tiver sinal."); if (!(x instanceof Erro || x.status)) console.warn(x); }
  if (b) b.disabled = false;
}
async function abrirPessoas() { est.pessoas = await D.pedir("usuarios"); sujo = false; if (endereco() === "pessoas") desenhar(); }
async function abrirHistorico() { est.historico = await D.pedir("historico"); if (endereco() === "historico") desenhar(); }

document.addEventListener("submit", (e) => {
  e.preventDefault();
  if (naHora[e.target.id]) { comServidor(e.target.querySelector("[type=submit]"), naHora[e.target.id]); return; }
  if (!D.demo && !D.pronto) { nota("Os dados ainda não abriram. Espere um pouco e salve de novo."); return; }
  try { formularios[e.target.id](); } catch (x) { if (x instanceof Erro) nota(x.message); else throw x; }
});

async function copiar(texto, ok) { try { await navigator.clipboard.writeText(texto); nota(ok); } catch { nota("O aparelho não deixou copiar. Tente de novo."); } }
// Apagar pede um segundo toque no mesmo botão.
function certeza(b, texto = "Toque de novo para apagar") { if (b.dataset.ok) return true; const era = b.textContent; b.dataset.ok = 1; b.textContent = texto; setTimeout(() => { if (b.isConnected) { delete b.dataset.ok; b.textContent = era; } }, 5000); return false; }
function limpar() { Object.assign(est, { dia: null, lancarDia: hoje(), lancarLocal: null, loteLocal: null, abrir: null, confirma: null, novoLocal: null, resolver: null }); $("nota").style.display = "none"; }
function mudaDia(n) { const d = G.somaDias(T.diaDoPainel(), n); if (d <= hoje()) { est.dia = d; desenhar(); } }
function mudaLancar(n) { const d = G.somaDias(est.lancarDia, n); if (d <= hoje()) { est.lancarDia = d; est.lancarLocal = null; est.confirma = null; desenhar(); scrollTo(0, 0); } }
const LISTA = { chamados: "oco", fiscalizacao: "doc", tratamentos: "trat", tarefas: "tar", cargas: "cargas", racao: "rac", visitas: "vis" };
const mudarItem = (t, id, novo, texto) => { const { id: _, ...antes } = D.S[t].find((x) => x.id === id); D.gravar({ t, id, d: { ...antes, ...novo } }); desenhar(); nota(texto, () => D.gravar({ t, id, d: antes })); };

async function baixar(filename, abas) { nota("Montando o arquivo…"); salvarArquivo(filename, await Planilha.montar(abas())); }
function salvarArquivo(filename, data) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(data); a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000); nota("Arquivo baixado.");
}

const acoes = {
  ir: (b) => ir(b.dataset.h),
  descartar(b) { if (certeza(b, "Toque de novo para perder o que não subiu")) { D.descartar(); desenhar(); } },
  sair(b) { if (D.naFila() && !certeza(b, "Há registros sem subir. Toque de novo para perder")) return; comServidor(b, async () => { await D.sair(); limpar(); est.pessoas = est.historico = null; location.hash = "hoje"; }); },
  senhaDe(b) { est.senhaDe = b.dataset.u || null; desenhar(); $("k-senha")?.focus(); },
  acesso(b) { const ativo = !!b.dataset.v; if (!ativo && !certeza(b, "Toque de novo para tirar o acesso")) return; comServidor(b, async () => { await D.pedir("pessoa", { usuario: b.dataset.u, ativo }); await abrirPessoas(); }); },
  async instalar() { await est.instalar.prompt(); },
  ver: (b) => { if (D.S.lotes.length) ir("g-" + b.dataset.l); else { est.loteLocal = b.dataset.l; ir("lotes"); } },
  escolher(b) { est.lancarLocal = b.dataset.l; est.confirma = null; ir("lancar"); },
  verDia(b) { est.dia = b.dataset.d; ir("hoje"); },
  lancarMenos: () => mudaLancar(-1), lancarMais: () => mudaLancar(1),
  escolherOutro() { est.lancarLocal = null; desenhar(); },
  lancarEm(b) { est.lancarLocal = b.dataset.l; est.lancarDia = b.dataset.d; ir("lancar"); },
  lancarDia(b) { est.lancarLocal = null; est.lancarDia = b.dataset.d; ir("lancar"); },
  novo(b) { est.novoLocal = b.dataset.l; est.abrir = null; ir(b.dataset.h); },
  editar(b) { est.abrir = b.dataset.id; desenhar(); document.querySelector("#tela form")?.scrollIntoView({ block: "start" }); },
  cancelar() { est.abrir = null; est.novoLocal = null; desenhar(); },
  apagar(b) { if (!certeza(b)) return; const t = LISTA[endereco()], id = est.abrir, { id: _, ...antes } = D.S[t].find((x) => x.id === id); D.gravar({ t, id, d: null }); est.abrir = null; desenhar(); nota("Apagado.", () => D.gravar({ t, id, d: antes })); },
  apagarDia(b) { if (!certeza(b)) return; const local = est.lancarLocal, dia = est.lancarDia, antes = G.registro(D.S, local, dia); D.gravar({ t: "dia", local, dia, d: null }); desenhar(); nota(`Dia apagado no ${local}.`, () => D.gravar({ t: "dia", local, dia, d: antes })); },
  comecar: (b) => mudarItem("oco", b.dataset.id, { andamento: hoje(), resp: D.eu && !D.demo ? D.eu.nome : "Você" }, "Chamado em andamento."),
  resolver(b) { est.resolver = b.dataset.id || null; desenhar(); $("z-solucao")?.focus(); },
  pagar: (b) => mudarItem("cargas", b.dataset.id, { pago: true, pagoEm: hoje() }, "Pagamento registrado."),
  feito(b) { const t = D.S.tar.find((x) => x.id === b.dataset.id); mudarItem("tar", t.id, t.repete ? { ultimo: hoje(), data: G.somaDias(hoje(), t.repete) } : { feito: hoje() }, t.repete ? `Feito. A próxima é em ${t.repete} dias.` : "Feito."); },
  ideia(b) { $("a-titulo").value = b.dataset.t; $("a-repete").value = b.dataset.n; sujo = true; $("a-data").focus(); },
  ideiaDoc(b) { $("d-nome").value = b.dataset.t; $("d-orgao").value = b.dataset.o; sujo = true; $("d-numero").focus(); },
  lote(b) { est.loteLocal = b.dataset.l || null; desenhar(); scrollTo(0, 0); },
  cadastrarLote(b) { est.loteLocal = b.dataset.l; ir("lotes"); },
  encerrar(b) { if (!certeza(b, "Toque de novo para encerrar")) return; const { id, ...antes } = D.S.lotes.find((x) => x.local === est.loteLocal && !x.fim); D.gravar({ t: "lotes", id, d: { ...antes, fim: hoje() } }); est.loteLocal = null; desenhar(); nota("Lote encerrado.", () => D.gravar({ t: "lotes", id, d: antes })); },
  diaMenos: () => mudaDia(-1), diaMais: () => mudaDia(1),
  copiar: () => copiar(G.textoResumo(D.S, T.diaDoPainel()), "Resumo copiado. Cole no WhatsApp."),
  demo() { limpar(); D.verExemplo(true); ir("hoje"); },
  sairDemo() { limpar(); D.verExemplo(false); desenhar(); },
  foto(b) { est.fotoLocais = b.dataset.l ? [b.dataset.l] : []; est.fotoDias = 1; ir("foto"); },
  fotoBaixar: async () => salvarArquivo(nomeFoto(), await foto),
  // Abre o compartilhar do aparelho. Onde ele não existe, copia a foto; se nem isso der, baixa.
  async fotoCompartilhar() {
    const png = await foto, files = [new File([png], nomeFoto(), { type: "image/png" })];
    if (navigator.canShare?.({ files })) try { await navigator.share({ files }); return; } catch (e) { if (e?.name === "AbortError") return; }
    try { await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]); }
    catch { return acoes.fotoBaixar(); }
    if (matchMedia("(pointer:fine)").matches) nota("Foto copiada. Cole na conversa com Ctrl+V.", () => open("https://web.whatsapp.com/", "_blank", "noopener"), "Abrir WhatsApp");
    else nota("Foto copiada. Abra o WhatsApp, segure o dedo na mensagem e toque em Colar.");
  },
  excel: () => baixar(`granja-${hoje()}.xlsx`, () => Planilha.abas(D.S, T.diaDoPainel())),
  excelFiscal: () => baixar(`fiscalizacao-${hoje()}.xlsx`, () => Planilha.fiscal(D.S, hoje())),
  folhaPapel: () => baixar("folha-do-dia.xlsx", () => Planilha.folha(D.S, hoje())),
  copiarDados: () => copiar(Planilha.colavel(Planilha.abas(D.S, T.diaDoPainel())[1]), "Copiado. Cole no Excel ou no Google Planilhas."),
};
document.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (b) acoes[b.dataset.a](b); });
// Tocar em Lançar no menu sempre volta para a escolha do galinheiro.
$("menu").addEventListener("click", (e) => { if (e.target.closest("a")?.hash !== "#lancar") return; est.lancarLocal = null; est.confirma = null; if (location.hash === "#lancar") { desenhar(); scrollTo(0, 0); } });
for (const ev of ["pointerdown", "pointermove"]) document.addEventListener(ev, (e) => { const s = e.target.closest?.("svg.graf"); if (s) T.marcar(s, e.clientX); });
// Na folha com todos, Enter passa para o próximo campo em vez de salvar pela metade.
document.addEventListener("keydown", (e) => { if (e.key !== "Enter" || !e.target.matches?.("#f-folha input")) return; e.preventDefault(); const c = [...document.querySelectorAll("#f-folha input")]; c[c.indexOf(e.target) + 1]?.focus(); });
let antes = endereco();
addEventListener("hashchange", () => { const h = endereco(); if (h !== antes) est.abrir = null; if (h === "folha") est.lancarLocal = null; est.resolver = null; if (!["chamados", "tratamentos"].includes(h)) est.novoLocal = null; antes = h; est.senhaDe = null; desenhar(); scrollTo(0, 0); if (!D.tela && !D.demo) { if (h === "pessoas") comServidor(null, abrirPessoas); if (h === "historico") comServidor(null, abrirHistorico); } });
let larg = innerWidth; addEventListener("resize", () => { if (innerWidth !== larg) { larg = innerWidth; T.graficos(); } });

// Instalar como aplicativo, onde o navegador oferece.
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); est.instalar = e; if (location.hash === "#mais" && !sujo) desenhar(); });
addEventListener("appinstalled", () => { est.instalar = null; if (!sujo) desenhar(); });
navigator.serviceWorker?.register("/sw.js").catch(() => { });
desenhar(); D.ligar();
}
