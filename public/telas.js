// Desenha cada tela. Cada função devolve o HTML; todo texto vindo dos dados passa por esc().
{
const G = Granja, D = Dados, { fmt } = G;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const hoje = () => G.iso(new Date());
const nomeLocal = (l) => !l ? "Granja toda" : l[0] === "P" ? "Pinteiro " + l[1] : "Galinheiro " + l;
const est = { dia: null, lancarDia: hoje(), lancarLocal: null, loteLocal: null, abrir: null, confirma: null, periodo: 7, medida: "postura", grafLocal: "granja", resolver: null, novoChamado: false, ordem: "postura", melhor: false, bloco: "", fotoDias: 1, fotoLocais: [], fotoDinheiro: false, novoLocal: null, pessoas: null, historico: null, senhaDe: null, instalar: null };
const diaDoPainel = () => est.dia || G.ultimoDia(D.S, hoje()) || hoje();
const mostra = (n) => n == null ? "" : String(n).replace(".", ",");
const campo = (id, rotulo, valor, dica = "", extra = "") => `<label for="${id}">${rotulo}<input id="${id}" inputmode="decimal" autocomplete="off" value="${esc(valor)}" ${extra}>${dica ? `<small>${dica}</small>` : ""}</label>`;
const texto = (id, rotulo, valor, dica = "", max = 80) => `<label for="${id}">${rotulo}<input id="${id}" maxlength="${max}" autocomplete="off" value="${esc(valor)}">${dica ? `<small>${dica}</small>` : ""}</label>`;
const dataCampo = (id, rotulo, valor, dica = "", extra = "") => `<label for="${id}">${rotulo}<input type="date" id="${id}" value="${esc(valor)}" ${extra}>${dica ? `<small>${dica}</small>` : ""}</label>`;
const escolha = (id, rotulo, ops, valor) => `<label for="${id}">${rotulo}<select id="${id}">${ops.map(([k, n]) => `<option value="${esc(k)}" ${k === (valor ?? "") ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>`;
const locaisOps = [["", "Granja toda"], ...G.LOCAIS.map((l) => [l, nomeLocal(l)])];
const abas = (lista, atual) => `<div class="abas">${lista.map(([k, n]) => `<a href="#${k}" ${k === atual ? 'aria-current="page"' : ""}>${n}</a>`).join("")}</div>`;
// O título à esquerda e, à direita, as abas ou os botões da tela.
const topo = (titulo, direita, sub = "") => `<header class="topo"><div><h1>${titulo}</h1>${sub ? `<p class="leve">${sub}</p>` : ""}</div>${direita}</header>`;
// Abre o WhatsApp com a mensagem pronta. O funcionário fala direto com o dono; o dono escolhe para quem mandar.
const foneDono = () => String(D.S.cfg.contato?.tel || "").replace(/\D/g, "");
const whats = (mensagem, rotulo = "Mandar no WhatsApp", classe = "") => `<a class="botao ${classe}" target="_blank" rel="noopener" href="https://wa.me/${!dono() && foneDono().length >= 10 ? foneDono() : ""}?text=${encodeURIComponent(mensagem)}">${rotulo}</a>`;
const ABAS_CHAMADOS = [["chamados", "Chamados"], ["tratamentos", "Tratamentos"], ["tarefas", "Tarefas"]];
const dono = () => D.demo || D.eu?.papel === "dono";
const ABAS_OVOS = [["ovos", "Estoque"], ["cargas", "Cargas"]];
const apagar = (existe) => existe ? '<button type="button" class="mau" data-a="apagar">Apagar</button>' : "";
const comecar = () => !dono() ? '<div class="caixa"><p>O dono ainda não cadastrou os lotes. Peça para ele cadastrar em Mais, Lotes.</p></div>' : `<div class="caixa pilha"><h2>Comece pelos lotes</h2><p>Diga quantas aves há em cada galinheiro. Depois é só lançar os números do dia.</p><div class="lin"><button data-a="ir" data-h="lotes">Cadastrar os lotes</button><button class="sec" data-a="demo">Ver com dados de exemplo</button></div></div>`;

// O mapa segue a posição real dos galinheiros. "como" muda o que cada um mostra e faz.
function mapa(dia, como, escolhido) {
  const g = (l) => {
    const c = G.calcular(D.S, l, dia), av = c.lote ? G.avisos(D.S, l, dia) : [], n = como === "ver" ? Math.max(0, ...av.map((a) => a.nivel)) : 0;
    let v, dito;
    if (!c.lote) { v = "–"; dito = "sem lote"; }
    else if (!c.r) { v = "falta"; dito = "falta lançar"; }
    else if (como === "lancar") { v = "✓"; dito = "lançado"; }
    else if (c.postura != null) { const p = G.tendencia(D.S, l, dia).v; v = fmt(p) + "%"; dito = `produção de ${fmt(p, 1)}%`; }
    else { v = "✓"; dito = `lançado, ${c.r.mortas || 0} mortas`; }
    if (n) dito += ", com aviso";
    return `<button class="g ${!c.lote || !c.r ? "falta" : n ? "n" + n : ""}" id="m-${l}" data-a="${como === "ver" ? "ver" : "escolher"}" data-l="${l}" aria-label="${nomeLocal(l)}: ${dito}" ${escolhido === l ? 'aria-pressed="true"' : ""} ${como === "lancar" && !c.lote ? "disabled" : ""}><span><b>${l}${n ? "!" : ""}</b>${v}</span></button>`;
  };
  const f = (b) => `<div class="fila"><h3>${b.nome}</h3><div>${b.locais.map(g).join("")}</div></div>`, [b, a, c, p] = G.BLOCOS;
  return `<div class="mapa"><div class="casas">${f(b)}${f(a)}<div class="canto">${f(c)}${f(p)}</div></div>${como === "ver" ? "<p>O número é a produção: quantos ovos para cada 100 galinhas. Amarelo pede atenção, vermelho é urgente.</p>" : ""}</div>`;
}

const num = (v, r, s = "") => `<div><span class="n">${v}</span>${r}${s ? `<br><span class="leve">${s}</span>` : ""}</div>`;
function mudanca(agora, antes, casas, unidade = "") {
  if (agora == null || antes == null) return "";
  const d = agora - antes;
  return Math.abs(d) < 0.5 / 10 ** casas ? "igual à média da semana" : `${fmt(Math.abs(d), casas)}${unidade} ${d > 0 ? "acima" : "abaixo"} da média da semana`;
}
const emCaixas = (ovos) => `${fmt(ovos / 360, ovos % 360 ? 1 : 0)} <small>caixas</small>`;
const itens = (p) => p.map((a) => `<button class="item n${a.nivel}" data-a="ir" data-h="${a.ir}"><b>${a.local || "Geral"}</b><span>${esc(a.texto)}</span></button>`).join("");

// Uma conclusão da análise, com a prova e o que fazer.
const diz = (x) => `<div class="diz ${x.nivel === 0 ? "bom" : x.nivel > 1 ? "ruim" : ""}"><h3>${esc(x.titulo)}</h3>${x.provas.map((p) => `<p>${esc(p)}</p>`).join("")}${x.faca ? `<p><b>${esc(x.faca)}</b></p>` : ""}${x.ir ? `<button class="sec" data-a="ir" data-h="${x.ir}">Abrir o ${x.ir.slice(2)}</button>` : ""}</div>`;

function telaHoje() {
  const S = D.S, dia = diaDoPainel();
  if (!S.lotes.length) return `<h1>Granja em dia</h1>${D.pronto || D.demo ? comecar() : D.erro ? "" : "<p>Abrindo os dados…</p>"}${mapa(dia, "ver")}`;
  const t = G.resumo(S, dia), p = G.pendencias(S, dia, hoje()), quando = dia === hoje() ? "Hoje" : dia === G.somaDias(hoje(), -1) ? "Ontem" : G.br(dia);
  const urg = [...new Set(t.avisos.filter((a) => a.nivel >= 2).map((a) => a.local))], m = (c) => G.mediaGranja(S, dia, c), p3 = G.tendenciaGranja(S, dia);
  const titulo = !t.lancados ? `${quando}: nada lançado ainda` : urg.length ? `${quando}: olhe ${urg.join(", ")}` : `${quando}: tudo dentro do normal`;
  const curtos = p.slice(0, 6), resto = p.slice(6), dizem = dono() ? G.decisoes(S, dia, 7) : [];
  const fazer = `<section><h2>O que fazer</h2>${t.faltam.length ? `<button class="item n1" data-a="lancarDia" data-d="${dia}"><b>${t.faltam.length}</b><span>Falta lançar: ${t.faltam.join(", ")}</span></button>` : ""}<div>${itens(curtos)}</div>${resto.length ? `<details><summary>Ver mais ${resto.length}</summary>${itens(resto)}</details>` : ""}${!p.length && !t.faltam.length ? "<p>Nada pendente.</p>" : ""}</section>`;
  return `${topo(titulo, `<div class="lin"><button class="sec" data-a="diaMenos" aria-label="Dia anterior">‹</button><input type="date" id="painel-dia" value="${dia}" max="${hoje()}" aria-label="Dia" style="width:auto;flex:0 1 170px"><button class="sec" data-a="diaMais" aria-label="Próximo dia" ${dia >= hoje() ? "disabled" : ""}>›</button><button data-a="foto" data-l="">Compartilhar foto</button>${whats(G.textoResumo(S, dia), "Mandar no WhatsApp", "sec")}</div>`)}
  <div class="nums">${num(emCaixas(t.ovos), "de ovos colhidos", `${fmt(t.ovos)} ovos`)}${num(p3 != null ? fmt(p3, 1) + "%" : "–", "de produção, em 3 dias", mudanca(p3, m("postura"), 1, " pontos"))}${num(fmt(t.mortas), "aves mortas", mudanca(t.mortas, m("mortas"), 0))}${num(t.ruinsPct != null ? fmt(t.ruinsPct, 1) + "%" : "–", "de ovos sujos", `${fmt(t.ruins)} ovos`)}</div>
  <div class="lado" id="hoje-mapa">${mapa(dia, "ver")}${fazer}</div>
  ${dono() ? `<section><div><h2>O que os números dizem</h2><p class="leve">Últimos 7 dias contra os 7 de antes.</p></div><div class="dizem">${dizem.slice(0, 3).map(diz).join("") || "<p>Nenhum galinheiro saiu do comum nos últimos 7 dias.</p>"}</div><div><button class="sec" data-a="ir" data-h="analise">Ver a análise completa</button></div></section>` : ""}
  <section><h2>Produção em 30 dias</h2><svg class="graf" data-graf="granja" data-dia="${dia}" role="img" aria-label="Produção da granja nos últimos 30 dias"></svg><p class="leve">Toque no gráfico para ver cada dia.</p></section>`;
}

function telaGalinheiro(l) {
  const S = D.S, dia = diaDoPainel(), c = G.calcular(S, l, dia), voltar = '<div><button class="liso" data-a="ir" data-h="hoje">‹ Voltar ao mapa</button></div>';
  if (!c.lote) return `${voltar}<h1>${nomeLocal(l)}</h1><div class="caixa pilha"><p>Sem aves cadastradas neste dia.</p>${dono() ? `<div><button data-a="cadastrarLote" data-l="${l}">Cadastrar lote</button></div>` : ""}</div>`;
  const e = l[0] !== "P" ? G.esperado(c.lote.linhagem, c.semana) : null, av = G.avisos(S, l, dia), car = G.carencia(S, l, hoje()), linhas = [], hist = [];
  for (let i = 0; i < 14; i++) { const x = G.calcular(S, l, G.somaDias(dia, -i)); if (x.r) { linhas.push(`<tr><td>${G.br(x.dia).slice(0, 5)}</td><td>${x.r.ovos != null ? fmt(x.r.ovos / 360, 1) : "–"}</td><td>${x.postura != null ? fmt(G.tendencia(S, l, x.dia).v, 1) + "%" : "–"}</td><td>${x.ruins != null ? fmt(x.ruins, 1) + "%" : "–"}</td><td>${fmt(x.r.mortas)}</td><td>${x.gramas != null ? fmt(x.gramas) + " g" : "–"}</td></tr>`); if (x.r.obs) hist.push([x.dia, "Observação", x.r.obs]); } }
  for (const o of S.oco) if (o.local === l) hist.push([o.data, `Chamado: ${o.tipo}${o.resolvido ? ", resolvido" : ", aberto"}`, [o.texto, o.solucao].filter(Boolean).join(". Solução: ")]);
  for (const t of S.trat) if (t.locais.includes(l)) hist.push([t.inicio, t.tipo, t.produto]);
  hist.sort((a, b) => (a[0] < b[0] ? 1 : -1));
  return `${voltar}<div class="pilha"><h1>${nomeLocal(l)}</h1><p>${fmt(c.aves)} aves${c.semana != null ? `, ${c.semana} semanas de vida` : ""}. Dia ${G.br(dia)}${c.r?.por ? `, lançado por ${esc(c.r.por)}` : ""}.</p></div>
  <div class="lin"><button data-a="lancarEm" data-l="${l}" data-d="${dia}">${c.r ? "Corrigir o dia" : "Lançar o dia"}</button><button class="sec" data-a="novo" data-h="chamados" data-l="${l}">Abrir chamado</button><button class="sec" data-a="novo" data-h="tratamentos" data-l="${l}">Registrar tratamento</button>${l[0] !== "P" ? `<button class="sec" data-a="foto" data-l="${l}">Compartilhar foto</button>` : ""}</div>
  <div class="nums">${l[0] !== "P" ? num(c.r?.ovos != null ? `${fmt(c.r.ovos / 360, c.r.ovos % 360 ? 1 : 0)} <small>caixas</small>` : "–", "de ovos colhidos", c.r?.sujos ? G.caixas(c.r.sujos).replace("cx", "de sujos") : "") + num(c.postura != null ? fmt(G.tendencia(S, l, dia).v, 1) + "%" : "–", "de produção, em 3 dias", e ? `guia: ${fmt(e.min)}% a ${fmt(e.max)}%` : "") : ""}${num(c.r ? fmt(c.r.mortas) : "–", "aves mortas no dia", `${fmt(c.mortasTotal)} desde ${G.br(c.lote.inicio).slice(0, 5)} (${fmt(c.mortalidadeTotal, 1)}%)`)}${num(c.gramas != null ? fmt(c.gramas) + " g" : "–", "de ração por ave", c.r?.racao ? fmt(c.r.racao) + " kg" : "")}</div>
  ${car ? `<div class="caixa ruim"><b>Não vender os ovos até ${G.br(car)}.</b> Há tratamento com carência.</div>` : ""}
  ${av.length ? `<div class="caixa ${av[0].nivel > 1 ? "ruim" : ""}">${av.map((a) => esc(a.texto)).join("<br>")}</div><section><h2>O que conferir, nesta ordem</h2><ol class="passos">${G.conferir(S, l, dia).map((x) => { const i = x.indexOf(":"); return `<li>${i > 0 && i < 20 ? `<b>${esc(x.slice(0, i + 1))}</b>${esc(x.slice(i + 1))}` : esc(x)}</li>`; }).join("")}</ol><p class="leve">São as causas mais comuns, não um diagnóstico. Achou? Toque em Abrir chamado.</p></section>` : ""}
  ${l[0] !== "P" ? `<section><h2>Produção em 30 dias</h2><svg class="graf" data-graf="${l}" data-dia="${dia}" role="img" aria-label="Produção do ${nomeLocal(l)} em 30 dias"></svg>${e ? '<p class="leve">Toque no gráfico para ver cada dia. A faixa clara é o esperado para a idade, pelo guia da linhagem.</p>' : '<p class="leve">Toque no gráfico para ver cada dia.</p>'}</section>` : ""}
  <div class="duas"><section><h2>Últimos dias</h2><div class="scroll"><table><thead><tr><th>Dia</th><th>Caixas</th><th>Produção</th><th>Sujos</th><th>Mortas</th><th>Ração</th></tr></thead><tbody>${linhas.join("") || '<tr><td colspan="6">Nada lançado.</td></tr>'}</tbody></table></div></section>
  <section><h2>História do lote</h2><div>${hist.slice(0, 20).map(([d, a, b]) => `<div class="reg"><b>${G.br(d)}, ${esc(a)}</b>${b ? `<span>${esc(b)}</span>` : ""}</div>`).join("") || "<p>Nenhum chamado, tratamento ou observação.</p>"}</div></section></div>`;
}

const ABAS_LANCAR = [["lancar", "Um por um"], ["folha", "Todos de uma vez"]];
// Uma linha por galinheiro, para passar a folha de papel para o sistema. Mostra só os que faltam.
function telaFolha(comLote, d) {
  const c = (l, k, nome) => `<input id="x-${l}-${k}" inputmode="decimal" autocomplete="off" aria-label="${l}, ${nome}">`, faltam = comLote.filter((l) => !G.registro(D.S, l, d));
  return `<form id="f-folha"><p>Preencha as linhas que quiser e salve no fim. Meia caixa se escreve 0,5.</p><div class="grade"><div class="cab"><span></span><span>Comercial caixas</span><span>Sujos caixas</span><span>Aves mortas</span><span>Ração kg</span></div>${faltam.map((l) => `<div><b>${l}</b>${l[0] === "P" ? "<span></span><span></span>" : c(l, "cx", "caixas de ovos comerciais") + c(l, "sj", "caixas de ovos sujos")}${c(l, "mo", "aves mortas")}${c(l, "ra", "ração em quilos")}</div>`).join("")}</div><div class="caixa" id="conta" aria-live="polite" hidden></div><div class="lin"><button type="submit" class="cresce">Salvar todos</button><button type="button" class="sec" data-a="folhaPapel">Imprimir folha em branco</button></div></form>`;
}

// A mesma tabela em branco, para imprimir e anotar à mão no galpão.
function folhaPapel() {
  const com = G.LOCAIS.filter((l) => G.loteEm(D.S, l, hoje())), ls = com.length ? com : G.LOCAIS;
  return `<h1>Folha do dia</h1><p>Dia ____/____/______ &nbsp; Quem anotou: ______________________________</p><table><thead><tr><th>Local</th><th>Comercial (caixas)</th><th>Sujos (caixas)</th><th>Aves mortas</th><th>Ração (kg)</th><th>Problema ou observação</th></tr></thead><tbody>${ls.map((l) => `<tr><td><b>${l}</b></td>${l[0] === "P" ? "<td>–</td><td>–</td>" : "<td></td><td></td>"}<td></td><td></td><td></td></tr>`).join("")}</tbody></table>`;
}

function telaLancar(h = "lancar") {
  const S = D.S, d = est.lancarDia;
  if (!S.lotes.length) return `<h1>Lançar o dia</h1>${comecar()}`;
  const comLote = G.LOCAIS.filter((l) => G.loteEm(S, l, d)), feitos = comLote.filter((l) => G.registro(S, l, d)).length;
  if (est.lancarLocal && !comLote.includes(est.lancarLocal)) est.lancarLocal = null;
  const l = est.lancarLocal;
  const tudo = feitos === comLote.length && feitos, semLote = G.LOCAIS.length - comLote.length;
  if (!l) return `<div class="pilha">${topo(`${tudo ? "Tudo lançado" : h === "folha" ? "Todos de uma vez" : "Qual galinheiro?"}`, abas(ABAS_LANCAR, h))}<div class="lin"><button class="sec" data-a="lancarMenos" aria-label="Dia anterior">‹</button><input type="date" id="lancar-dia" value="${d}" max="${hoje()}" aria-label="Dia" style="width:auto;flex:0 1 170px"><button class="sec" data-a="lancarMais" aria-label="Próximo dia" ${d >= hoje() ? "disabled" : ""}>›</button><p class="cresce">${feitos} de ${comLote.length} prontos</p></div><div class="barra"><i style="width:${comLote.length ? (feitos / comLote.length) * 100 : 0}%"></i></div></div>
  ${tudo ? `<div class="caixa pilha"><p><b>Errou algum número?</b> Toque no galinheiro para abrir e corrigir.</p><div class="lin"><button data-a="verDia" data-d="${d}">Ver como ficou o dia</button><button class="sec" data-a="lancarMenos">Lançar o dia anterior</button></div></div>` : ""}
  ${h === "folha" && !tudo ? telaFolha(comLote, d) : mapa(d, "lancar")}${semLote && h !== "folha" && dono() ? `<div class="lin"><p class="cresce leve">${semLote} ${semLote > 1 ? "locais estão" : "local está"} sem lote e não ${semLote > 1 ? "podem" : "pode"} ser lançado${semLote > 1 ? "s" : ""}.</p><button class="sec" data-a="ir" data-h="lotes">Cadastrar lotes</button></div>` : ""}`;
  const c = G.calcular(S, l, d), v = c.r || {}, o = G.registro(S, l, G.somaDias(d, -1)) || {}, p = l[0] === "P";
  const ontem = (x) => o[x] != null ? `ontem ${fmt(o[x])}` : "", limpos = (r) => r.ovos - (r.sujos || 0);
  const extras = ["agua", "tmax", "tmin", "pesoOvo", "retiradas"].some((x) => v[x] != null);
  return `<div><button class="liso" data-a="escolherOutro">‹ Escolher outro</button></div><div class="pilha"><h1>${nomeLocal(l)}</h1><p>${G.br(d)}, ${fmt(c.aves)} aves. ${feitos} de ${comLote.length} prontos.</p></div>
  <form id="f-dia" style="gap:26px;max-width:640px">
  ${p ? "" : `<fieldset><legend>Ovos, em caixas <small>meia caixa se escreve 0,5</small></legend><div class="campos">${campo("caixas", "Comercial", v.ovos != null ? emCx(limpos(v)) || 0 : "", o.ovos != null ? "ontem " + G.caixas(limpos(o)) : "")}${campo("s-caixas", "Sujos", v.sujos != null ? emCx(v.sujos) || 0 : "", o.sujos != null ? "ontem " + G.caixas(o.sujos) : "")}</div></fieldset>`}
  <fieldset><legend>Aves e ração</legend><div class="campos">${campo("mortas", "Aves mortas", mostra(v.mortas), ontem("mortas"))}${campo("racao", "Ração (kg)", mostra(v.racao), ontem("racao"))}</div></fieldset>
  <details ${extras ? "open" : ""}><summary>Água, temperatura e outros</summary><div class="campos">${campo("agua", "Água (litros)", mostra(v.agua), ontem("agua"))}${campo("tmax", "Temperatura máxima (°C)", mostra(v.tmax))}${campo("tmin", "Temperatura mínima (°C)", mostra(v.tmin))}${p ? "" : campo("pesoOvo", "Peso médio do ovo (g)", mostra(v.pesoOvo))}${campo("retiradas", "Aves retiradas", mostra(v.retiradas), "vendidas ou transferidas")}</div></details>
  <label for="obs">Observação<textarea id="obs" rows="2" maxlength="400">${esc(v.obs)}</textarea></label>
  <div class="caixa" id="conta" aria-live="polite">Preencha os campos para ver o total.</div>
  <div class="lin"><button type="submit" class="cresce">Salvar e ir para o próximo</button>${c.r ? '<button type="button" class="mau" data-a="apagarDia">Apagar o dia</button>' : ""}</div></form>`;
}

const contatoDono = () => { const c = D.S.cfg.contato, n = String(c?.tel || "").replace(/\D/g, ""); return !c || !(n || c.email) ? "" : `<div class="caixa pilha"><p><b>${esc(c.nome || "Dono")}</b>${c.tel ? `<br>${esc(c.tel)}` : ""}${c.email ? `<br>${esc(c.email)}` : ""}</p><div class="lin">${n.length >= 10 ? `<a class="botao" href="https://wa.me/${n}" target="_blank" rel="noopener">Chamar no WhatsApp</a>` : ""}${c.email ? `<a class="botao sec" href="mailto:${esc(c.email)}">Mandar e-mail</a>` : ""}</div></div>`; };
// Como o mesmo tipo de chamado foi resolvido das últimas vezes.
const jaResolveu = (tipo) => { const v = G.solucoes(D.S, tipo); return !v.length ? "" : `<div class="caixa"><b>Das últimas vezes, o que resolveu:</b><br>${v.map((o) => `${o.local || "Granja"}, ${G.br(o.resolvido).slice(0, 5)}: ${esc(o.solucao)}`).join("<br>")}</div>`; };
function telaChamados() {
  const S = D.S, x = S.oco.find((o) => o.id === est.abrir), novo = !x && (est.novoChamado || est.novoLocal != null), abertos = S.oco.filter((o) => !o.resolvido).sort((a, b) => b.urgencia - a.urgencia || (a.data > b.data ? 1 : -1)), velhos = S.oco.filter((o) => o.resolvido);
  const tempo = (o) => { const n = G.diasEntre(o.data, o.resolvido || hoje()); return o.resolvido ? (n ? `em ${G.dias(n)}` : "no mesmo dia") : n ? `há ${G.dias(n)}` : "hoje"; };
  const cartao = (o) => {
    const e = G.situacao(o), id = esc(o.id);
    const estado = e === "resolvido" ? `Resolvido ${tempo(o)}, em ${G.br(o.resolvido)}` : e === "andamento" ? `Em andamento${o.resp ? ` com ${esc(o.resp)}` : ""}, aberto ${tempo(o)}` : `Aberto ${tempo(o)}. Ninguém pegou ainda`;
    return `<article class="chamado ${e} ${o.urgencia > 1 && !o.resolvido ? "urgente" : ""}"><b class="onde">${o.local || "Geral"}</b>
      <div class="que"><h3>${esc(o.tipo)}${o.urgencia > 1 && !o.resolvido ? ' <span class="selo">Urgente</span>' : ""}</h3>${o.texto ? `<p>${esc(o.texto)}</p>` : ""}<p class="leve">${estado}</p>${o.solucao ? `<p><b>Solução:</b> ${esc(o.solucao)}</p>` : ""}</div>
      ${est.resolver === o.id ? `<form id="f-resolver">${texto("z-solucao", "O que resolveu?", "", "ajuda quando acontecer de novo", 200)}<div class="lin"><button type="submit">Fechar chamado</button><button type="button" class="sec" data-a="resolver" data-id="">Cancelar</button></div></form>`
        : `<div class="lin">${o.resolvido ? "" : `${o.andamento ? "" : `<button data-a="comecar" data-id="${id}">Vou cuidar</button>`}<button ${o.andamento ? "" : 'class="sec"'} data-a="resolver" data-id="${id}">Resolvido</button>${whats(G.textoChamado(o), "WhatsApp", "sec")}`}<button class="liso" data-a="editar" data-id="${id}">Editar</button></div>`}</article>`;
  };
  const radios = (nome, ops, atual) => `<div class="chips">${ops.map(([k, r], i) => `<label><input type="radio" name="${nome}" id="${nome}-${i}" value="${k}" ${k === atual ? "checked" : ""}><span>${r}</span></label>`).join("")}</div>`;
  const form = !x && !novo ? "" : `<form id="f-oco" class="ficha"><h2>${x ? "Corrigir chamado" : "Novo chamado"}</h2><div class="metades"><div class="pilha">${escolha("o-local", "Onde", locaisOps, x ? x.local : est.novoLocal)}<fieldset><legend class="rotulo">O que é</legend>${radios("o-tipo", G.PROBLEMAS.map((p) => [p, p]), x?.tipo)}</fieldset></div>
    <div class="pilha"><label for="o-texto">O que aconteceu<textarea id="o-texto" rows="3" maxlength="400">${esc(x?.texto)}</textarea></label><fieldset><legend class="rotulo">Pressa</legend>${radios("o-urgencia", [["1", "Pode esperar"], ["2", "Urgente"]], String(x?.urgencia || 1))}</fieldset>
    <details ${x?.resp ? "open" : ""}><summary>Mudar o dia ou dizer quem cuida</summary><div class="campos">${dataCampo("o-data", "Dia", x?.data || hoje(), "", `max="${hoje()}"`)}${texto("o-resp", "Quem vai cuidar", x?.resp, "", 60)}</div></details></div></div>
    <div id="o-antes"></div><div class="caixa ruim" id="o-aviso" ${x?.tipo === "Aves doentes" ? "" : "hidden"}><b>Morte repentina de muitas aves, falta de ar, tremor, pescoço torto ou queda forte de ovos?</b> Não mexa nas aves e avise a IDARON na hora: 0800 643 4337. Isole o galinheiro e chame o veterinário.</div>
    <div class="lin"><button type="submit">${x ? "Salvar correção" : "Abrir chamado"}</button><button type="button" class="sec" data-a="cancelar">Cancelar</button>${apagar(x)}</div></form>`;
  const c = D.S.cfg.contato, falar = !dono() && foneDono().length >= 10 ? `<a class="botao sec" href="https://wa.me/${foneDono()}" target="_blank" rel="noopener">Falar com ${esc(c.nome || "o dono")}</a>` : "";
  return `${topo(abertos.length ? `${abertos.length} chamado${abertos.length > 1 ? "s" : ""} aberto${abertos.length > 1 ? "s" : ""}` : "Nenhum chamado aberto", abas(ABAS_CHAMADOS, "chamados"))}
  ${form || `<div class="lin"><button data-a="abrirChamado">Novo chamado</button>${falar}${abertos.length > 1 ? whats(G.textoChamados(abertos), "Mandar a lista no WhatsApp", "sec") : ""}</div>`}
  <section class="chamados">${abertos.map(cartao).join("") || '<div class="caixa"><p><b>Tudo resolvido.</b> Quando algo quebrar, faltar ou uma ave adoecer, toque em Novo chamado.</p></div>'}</section>
  ${velhos.length ? `<details><summary>Resolvidos (${velhos.length})</summary><section class="chamados">${velhos.slice(0, 50).map(cartao).join("")}</section></details>` : ""}`;
}

function telaTratamentos() {
  const S = D.S, x = S.trat.find((t) => t.id === est.abrir), marcados = x ? x.locais : est.novoLocal ? [est.novoLocal] : [], presos = G.LOCAIS.map((l) => [l, G.carencia(S, l, hoje())]).filter((y) => y[1]);
  return `${topo(`${presos.length ? `Não vender ovos de ${presos.map((y) => y[0]).join(", ")}` : "Nenhum galinheiro em carência"}`, abas(ABAS_CHAMADOS, "tratamentos"))}
  ${presos.length ? `<div class="caixa ruim">${presos.map(([l, f]) => `<b>${l}</b> até ${G.br(f)}`).join("<br>")}</div>` : ""}
  <div class="duas"><form id="f-trat"><h2>${x ? "Corrigir tratamento" : "Registrar tratamento"}</h2>${escolha("t-tipo", "Tipo", G.TRATOS.map((t) => [t, t]), x?.tipo || "Vacina")}
  <fieldset><legend class="rotulo">Onde</legend><div class="chips">${G.LOCAIS.map((l) => `<label><input type="checkbox" id="t-l-${l}" ${marcados.includes(l) ? "checked" : ""}><span>${l}</span></label>`).join("")}</div></fieldset>
  ${texto("t-produto", "Produto", x?.produto)}<div class="campos">${texto("t-dose", "Dose e como aplicou", x?.dose)}${texto("t-lote", "Lote do produto", x?.lote)}</div><div class="campos">${dataCampo("t-inicio", "Primeiro dia", x?.inicio || hoje())}${dataCampo("t-fim", "Último dia", x?.fim || hoje())}</div>
  ${campo("t-carencia", "Carência para ovos (dias)", mostra(x?.carencia), "está na bula. Se não tem, escreva 0")}${texto("t-resp", "Quem receitou ou aplicou", x?.responsavel)}
  <div class="lin"><button type="submit">${x ? "Salvar correção" : "Registrar"}</button>${x ? '<button type="button" class="sec" data-a="cancelar">Cancelar</button>' : ""}${apagar(x)}</div></form>
  <section><h2>Registrados</h2><div>${S.trat.slice(0, 60).map((t) => `<div class="reg"><b>${esc(t.tipo)}: ${esc(t.produto)}</b><span>${t.locais.join(", ")}</span><span class="leve">${G.br(t.inicio)}${t.fim !== t.inicio ? " a " + G.br(t.fim) : ""}${t.carencia ? `, carência até ${G.br(G.fimCarencia(t))}` : t.carencia === 0 ? ", sem carência" : ", carência não informada"}</span><div class="lin"><button class="sec" data-a="editar" data-id="${esc(t.id)}">Abrir</button></div></div>`).join("") || "<p>Nenhum tratamento registrado.</p>"}</div></section></div>`;
}

const IDEIAS = [["Análise da água", 365], ["Limpar caixa-d'água", 90], ["Conferir iscas de rato", 15], ["Procurar ácaro e piolho", 30], ["Conferir telas e cercas", 30], ["Pesar uma amostra das aves", 30], ["Testar o gerador", 7]];
function telaTarefas() {
  const S = D.S, x = S.tar.find((t) => t.id === est.abrir), ab = S.tar.filter((t) => !t.feito), atrasadas = ab.filter((t) => t.data <= hoje()).length;
  return `${topo(`${atrasadas ? `${atrasadas} tarefa${atrasadas > 1 ? "s" : ""} para hoje` : "Nenhuma tarefa para hoje"}`, abas(ABAS_CHAMADOS, "tarefas"))}
  <div class="duas"><section><h2>Próximas</h2><div>${ab.map((t) => `<div class="reg"><b>${esc(t.titulo)}</b><span class="leve">${t.local || "Granja toda"}, ${t.data < hoje() ? "era para " : ""}${G.br(t.data)}${t.repete ? `, a cada ${t.repete} dias` : ""}${t.ultimo ? `, feita em ${G.br(t.ultimo)}` : ""}</span><div class="lin"><button data-a="feito" data-id="${esc(t.id)}">Feito</button><button class="sec" data-a="editar" data-id="${esc(t.id)}">Abrir</button></div></div>`).join("") || "<p>Nenhuma tarefa marcada.</p>"}</div></section>
  <form id="f-tar"><h2>${x ? "Corrigir tarefa" : "Nova tarefa"}</h2>${x ? "" : `<div class="chips">${IDEIAS.map(([t, n]) => `<button type="button" class="sec" data-a="ideia" data-t="${esc(t)}" data-n="${n}">${esc(t)}</button>`).join("")}</div><p class="leve">A análise da água uma vez por ano é exigência da IN 56/2007. Os outros prazos são sugestões: acerte com o técnico.</p>`}${texto("a-titulo", "Tarefa", x?.titulo)}<div class="campos">${escolha("a-local", "Onde", locaisOps, x?.local)}${dataCampo("a-data", "Quando", x?.data || hoje())}${campo("a-repete", "Repetir a cada (dias)", mostra(x?.repete || ""), "vazio: só uma vez")}</div>
  <div class="lin"><button type="submit">${x ? "Salvar correção" : "Marcar tarefa"}</button>${x ? '<button type="button" class="sec" data-a="cancelar">Cancelar</button>' : ""}${apagar(x)}</div></form></div>`;
}

const tiposTexto = (o) => G.TIPOS.filter((t) => o[t.id]).map((t) => `${t.nome} ${G.caixas(o[t.id])}`).join(", ") || "sem ovos";
const emCx = (n) => n ? mostra(Math.round((n / 360) * 100) / 100) : "";
const camposTipos = (pre, o) => `<div class="campos">${campo(pre + "-comercial", "Comercial (caixas)", emCx(o?.comercial))}${campo(pre + "-sujo", "Sujo (caixas)", emCx(o?.sujo))}</div>`;

function telaOvos() {
  const e = G.estoque(D.S), i = D.S.cfg.ovosContados, presos = G.LOCAIS.filter((l) => G.carencia(D.S, l, hoje())), v = (n) => `${n < 0 ? "−" : ""}${fmt(Math.abs(n) / 360, n % 360 ? 1 : 0)} <small>caixas</small>`;
  return `${topo(`Ovos em estoque`, abas(ABAS_OVOS, "ovos"))}
  ${e.comercial < 0 || e.sujo < 0 ? '<div class="caixa ruim">Saiu mais do que entrou. Falta lançar algum dia, ou é preciso contar de novo aqui embaixo.</div>' : ""}${presos.length ? `<div class="caixa ruim"><b>Não venda os ovos de ${presos.join(", ")}.</b> Estão em carência.</div>` : ""}
  <div class="nums" style="max-width:640px">${num(v(e.comercial), "de comercial")}${num(v(e.sujo), "de sujo")}</div>
  <div class="lin"><button data-a="ir" data-h="cargas">Registrar carga</button></div>
  <form id="f-ovos" style="max-width:640px"><h2>Contar de novo</h2><p>${i ? "Quando contar as caixas de verdade, escreva aqui. A conta recomeça deste dia, antes da coleta." : "Quantas caixas já estavam guardadas quando vocês começaram a lançar?"} Depois é sozinho: entra o que foi lançado e sai o que foi nas cargas.</p>${dataCampo("w-data", "Dia da contagem", hoje(), "", `max="${hoje()}"`)}${camposTipos("w")}<div><button type="submit" class="sec">Salvar contagem</button></div>${i ? `<p class="leve">Última contagem em ${G.br(i.data)}: ${tiposTexto(i)}.</p>` : ""}</form>`;
}
function telaCargas() {
  const S = D.S, c = S.cargas.find((x) => x.id === est.abrir), soma = (v) => v.reduce((s, x) => s + x.valor, 0), receber = soma(S.cargas.filter((x) => !x.pago && x.valor)), atras = soma(S.cargas.filter((x) => G.vencida(x, hoje()))), cli = G.clientes(S, hoje(), 30);
  const prazo = (x) => x.pago ? `pago${x.pagoEm ? " em " + G.br(x.pagoEm).slice(0, 5) : ""}` : G.vencida(x, hoje()) ? `<span class="estado aberto">venceu há ${G.dias(G.diasEntre(x.vence, hoje()))}</span>` : x.vence ? `vence em ${G.br(x.vence).slice(0, 5)}` : "a receber";
  return `${topo(`${receber ? `R$ ${fmt(receber, 2)} a receber` : "Cargas"}`, abas(ABAS_OVOS, "cargas"))}${atras ? `<div class="caixa ruim"><b>R$ ${fmt(atras, 2)} já venceram.</b></div>` : ""}<div class="duas"><form id="f-carga"><h2>${c ? "Corrigir carga" : "Nova carga"}</h2><div class="campos">${dataCampo("c-data", "Dia", c?.data || hoje())}${texto("c-cidade", "Cidade", c?.cidade)}${texto("c-cliente", "Cliente", c?.cliente)}${texto("c-caminhao", "Caminhão", c?.caminhao)}</div>${camposTipos("c", c)}${campo("c-valor", "Valor total (R$)", mostra(c?.valor || ""))}
  <details ${c?.nf || c?.vence ? "open" : ""}><summary>Nota fiscal e prazo</summary><div class="campos">${texto("c-nf", "Número da nota", c?.nf, "", 44)}${dataCampo("c-vence", "Vence em", c?.vence, "avisa se passar do dia")}</div></details><label class="lin" style="display:flex"><input type="checkbox" class="sim" id="c-pago" ${c?.pago ? "checked" : ""}> Já foi pago</label>
  <div class="lin"><button type="submit">${c ? "Salvar carga" : "Registrar carga"}</button>${c ? '<button type="button" class="sec" data-a="cancelar">Cancelar</button>' : ""}${apagar(c)}</div></form>
  <section><h2>Últimas cargas</h2><div>${S.cargas.slice(0, 40).map((x) => `<div class="reg"><b>${G.br(x.data)}, ${esc(x.cidade || "cidade não informada")}</b><span>${esc(x.cliente || "Cliente não informado")}${x.caminhao ? ", " + esc(x.caminhao) : ""}</span><span class="leve">${tiposTexto(x)}${x.nf ? `, nota ${esc(x.nf)}` : ""}</span><div class="lin"><span class="cresce">${x.valor ? `<b>R$ ${fmt(x.valor, 2)}</b>, ${prazo(x)}` : "Sem valor"}</span>${x.valor && !x.pago ? `<button data-a="pagar" data-id="${esc(x.id)}">Recebi</button>` : ""}<button class="sec" data-a="editar" data-id="${esc(x.id)}">Abrir</button></div></div>`).join("") || "<p>Nenhuma carga registrada.</p>"}</div></section></div>
  ${cli.length ? `<section><h2>Quem compra, em 30 dias</h2><div class="scroll"><table><thead><tr><th>Cliente</th><th>Caixas</th><th>Preço médio</th><th>A receber</th></tr></thead><tbody>${cli.map((x) => `<tr><td><b>${esc(x.nome)}</b></td><td>${fmt(x.caixas)}</td><td>${x.preco ? "R$ " + fmt(x.preco, 2) : "–"}</td><td>${x.receber ? "R$ " + fmt(x.receber, 2) : "–"}</td></tr>`).join("")}</tbody></table></div><p class="leve">O preço médio junta comercial e sujo.</p></section>` : ""}`;
}

const PORTAS = [["ovos", "Ovos e cargas", "Estoque, vendas, notas e quem deve", 1], ["fiscalizacao", "Fiscalização", "Documentos, prazos e quem fiscaliza", 1], ["foto", "Compartilhar foto", "Uma imagem com todos os números, da granja toda ou de alguns"], ["lotes", "Lotes", "Quantas aves, idade e linhagem", 1], ["racao", "Ração", "Estoque, o que entrou e dias que faltam", 1], ["visitas", "Visitas", "Quem e que veículo entrou"], ["pessoas", "Pessoas", "Quem pode entrar e lançar", 1], ["historico", "Quem mexeu", "Tudo que foi lançado, mudado ou apagado", 1], ["ajustes", "Ajustes", "Preços, avisos e contato da granja", 1]];
const telaMais = () => `<h1>Mais</h1><div class="portas">${PORTAS.filter((p) => dono() && !(D.demo && ["pessoas", "historico"].includes(p[0])) || !p[3]).map(([h, t, s]) => `<a href="#${h}"><b>${t}</b><span class="leve">${s}</span></a>`).join("")}</div>
  <section><h2>Mandar no WhatsApp</h2><div class="lin">${whats(G.textoResumo(D.S, diaDoPainel()), "Resumo do dia")}<button class="sec" data-a="foto" data-l="">Foto do dia</button></div></section>
  ${dono() ? '<section><h2>Cópia de segurança</h2><p>Tudo o que foi lançado, em um arquivo. Baixe de vez em quando e guarde.</p><div><button class="sec" data-a="excel">Baixar em Excel</button></div></section>' : ""}
  ${contatoDono() ? `<section style="max-width:520px"><h2>Falar com a granja</h2>${contatoDono()}</section>` : ""}
  ${D.demo ? "" : `<section><h2>Sua conta</h2><p>${esc(D.eu.nome)}, ${dono() ? "dono" : "funcionário"}. Usuário: ${esc(D.eu.usuario)}.</p><div class="lin">${est.instalar ? '<button data-a="instalar">Instalar no celular</button>' : ""}<button class="sec" data-a="ir" data-h="senha">Trocar minha senha</button><button class="sec" data-a="sair">Sair</button></div>${est.instalar || matchMedia("(display-mode:standalone)").matches ? "" : '<p class="leve">Para ter o ícone na tela do celular: no Android, abra o menu do Chrome e toque em Instalar aplicativo. No iPhone, toque em Compartilhar e em Adicionar à Tela de Início.</p>'}</section><div><button class="sec" data-a="demo">Ver com dados de exemplo</button></div>`}`;
const voltarMais = '<div><button class="liso" data-a="ir" data-h="mais">‹ Mais</button></div>';

const MEDIDAS = { postura: ["Produção", "%", 1], caixas: ["Caixas", "", 1], sujos: ["Sujos", "%", 1], mortas: ["Mortas", "", 0], gramas: ["Ração por ave", " g", 0] };
function telaAnalise() {
  const S = D.S, fim = diaDoPainel(), n = est.periodo, l = G.periodo(S, fim, n), s = (c) => l.reduce((t, x) => t + (x[c] || 0), 0), conv = l.filter((x) => x.conversao), cm = conv.length ? conv.reduce((t, x) => t + x.conversao, 0) / conv.length : null, dizem = G.decisoes(S, fim, n);
  const { precoCaixa: pc, precoSujo: ps, precoRacao: pr } = S.cfg, din = l.filter((x) => x.sobra != null), R = (v) => `${v < 0 ? "−" : ""}R$ ${fmt(Math.abs(v))}`, RG = (v) => R(v).replace("R$ ", "<small>R$</small> "), radio = (nome, k, t, at) => `<label><input type="radio" name="${nome}" id="${nome}-${k}" value="${k}" ${k === at ? "checked" : ""}><span>${t}</span></label>`;
  // As colunas da comparação: a chave, o título e como mostrar.
  const ou = (v, f) => v != null ? f(v) : "–", cols = [["local", "Galinheiro", (x) => `<b>${x.local}</b>`], ["postura", "Produção", (x) => ou(x.postura, (v) => fmt(v, 1) + "%")], ["ovos", "Caixas", (x) => fmt(x.ovos / 360)], ["ruinsPct", "Sujos", (x) => ou(x.ruinsPct, (v) => fmt(v, 1) + "%")], ["mortas", "Mortas", (x) => fmt(x.mortas)], ...(din.length ? [["sobra", "Sobra", (x) => ou(x.sobra, R)]] : []), ["conversao", "Ração por dúzia", (x) => x.conversao ? fmt(x.conversao, 2) + " kg" : "–"]];
  if (!cols.some(([k]) => k === est.ordem)) est.ordem = "postura";
  const ordem = G.ordenar(l.filter((x) => !est.bloco || x.local[0] === est.bloco), est.ordem, est.melhor);
  // Uma caixa tem 30 dúzias: serve para saber até onde dá para baixar o preço.
  const porCaixa = cm && pr ? cm * pr * 30 : null;
  const dinheiro = !pc || !pr ? `<div class="caixa pilha"><p>Ponha o preço da caixa e da ração para ver quanto cada galinheiro deixa.</p><div><button data-a="ir" data-h="ajustes">Colocar os preços</button></div></div>`
    : !din.length ? '<p>Para esta conta é preciso lançar os ovos e a ração do mesmo dia.</p>'
      : `<div class="nums">${num(RG(s("venda")), "valem os ovos colhidos")}${num(RG(s("custo")), "de ração")}${num(RG(s("sobra")), "sobram depois da ração")}${ps ? num(RG((s("ruins") / 360) * (pc - ps)), "a menos por ovo sujo") : ""}</div>${porCaixa ? `<p><b>Cada caixa custa R$ ${fmt(porCaixa, 2)} só de ração.</b> Vendendo a R$ ${fmt(pc, 2)}, sobram R$ ${fmt(pc - porCaixa, 2)} para pagar todo o resto.</p>` : ""}<p class="leve">Conta pelos preços de Ajustes${ps ? "" : ", com o ovo sujo valendo zero até você pôr o preço dele"}. Não desconta funcionário, energia, embalagem, frete, remédio nem a compra das aves.</p>`;
  return `${topo(`Análise de ${n} dias`, `<div class="chips">${[7, 15, 30, 90].map((x) => radio("periodo", x, x + " dias", n)).join("")}</div>`, `Até ${G.br(fim)}, comparando com os ${n} dias de antes.`)}
  <div class="lado"><section><h2>O que dá para decidir</h2><div>${dizem.map(diz).join("") || "<p>Nenhum galinheiro saiu do comum neste período.</p>"}</div></section>
  <section><h2>O período em números</h2><div class="nums">${num(emCaixas(s("ovos")), "de ovos colhidos")}${num(emCaixas(s("ruins")), "de sujos")}${num(fmt(s("mortas")), "aves mortas")}${num(cm ? fmt(cm, 2) + " <small>kg</small>" : "–", "de ração por dúzia", cm && pr ? `R$ ${fmt(cm * pr, 2)} por dúzia` : "")}</div><h2 style="margin-top:14px">Dinheiro</h2>${dinheiro}</section></div>
  <section><div class="topo"><h2>Gráfico</h2><div class="ordem">${escolha("graf-local", "De onde", [["granja", "Granja toda"], ...G.GALINHEIROS.map((x) => [x, nomeLocal(x)])], est.grafLocal)}<div class="chips">${Object.entries(MEDIDAS).map(([k, m]) => radio("medida", k, m[0], est.medida)).join("")}</div></div></div><svg class="graf" data-graf="${est.grafLocal}" data-dia="${fim}" data-n="${n}" data-medida="${est.medida}" role="img" aria-label="${MEDIDAS[est.medida][0]} em ${n} dias"></svg><p class="leve">Toque no gráfico para ver cada dia.</p></section>
  <section><div class="topo"><h2>Compare os galinheiros</h2><div class="ordem">${escolha("ver-bloco", "Ver", [["", "Todos"], ["A", "Bloco A"], ["B", "Bloco B"], ["C", "Bloco C"]], est.bloco)}${escolha("ver-ordem", "Ordenar por", cols.map(([k, r]) => [k, r]), est.ordem)}${est.ordem === "local" ? "" : `<div class="chips">${radio("ver-melhor", "0", "Pior primeiro", est.melhor ? "1" : "0")}${radio("ver-melhor", "1", "Melhor primeiro", est.melhor ? "1" : "0")}</div>`}</div></div>
  <div class="scroll"><table><thead><tr>${cols.map(([k, r]) => `<th ${k === est.ordem ? 'class="eleita"' : ""}>${r}</th>`).join("")}</tr></thead><tbody>${ordem.map((x) => `<tr>${cols.map(([k, , f]) => `<td ${k === est.ordem ? 'class="eleita"' : ""}>${f(x)}</td>`).join("")}</tr>`).join("") || `<tr><td colspan="${cols.length}">Nada lançado neste período.</td></tr>`}</tbody></table></div><p class="leve">Lote muito novo ou muito velho bota menos. Olhe a idade antes de comparar.</p>
  <details><summary>O que é a produção?</summary><p>É quantos ovos saíram no dia para cada 100 galinhas. Se é 87%, de cada 100 galinhas 87 botaram. O veterinário e os guias das linhagens chamam isso de <b>postura</b>.</p></details></section>
  <div class="lin">${whats(G.textoAnalise(S, fim, n))}<button class="sec" data-a="foto" data-l="">Compartilhar foto</button></div>`;
}

// ---------- Fiscalização ----------
const ORGAOS = [
  ["IDARON", "Saúde das aves em Rondônia: cadastro da granja, trânsito de aves, visitas e doenças. Também cuida da inspeção estadual dos ovos (SIE), para vender em outras cidades do estado.", "0800 643 4337", "tel:08006434337", "http://www.idaron.ro.gov.br/"],
  ["Ministério da Agricultura (MAPA)", "Faz as regras do país e cuida da inspeção federal (SIF), para vender em outros estados.", "", "", "https://www.gov.br/agricultura/"],
  ["Prefeitura", "Inspeção municipal (SIM), para vender só na cidade, e alvará. Alguns municípios também dão a licença ambiental.", "", "", ""],
  ["SEDAM", "Licença ambiental do estado e outorga da água do poço.", "", "", "https://rondonia.ro.gov.br/sedam/"],
];
const REGRAS = [
  "Registro de pessoas e veículos que entram, guardado por 2 anos. O sistema guarda em Visitas.",
  "Veículo desinfetado na entrada e na saída.",
  "Tela nos galinheiros com malha de até 2,54 cm e cerca em volta.",
  "Análise da água uma vez por ano.",
  "Controle de ratos e insetos com registro. Destino certo para aves mortas, esterco e ovos descartados.",
  "Ovo sujo e inteiro pode ser lavado. Ovo trincado não pode ser lavado, e trincado e sujo vai para o descarte.",
];
const sinal = (ok) => `<svg viewBox="0 0 24 24" aria-hidden="true" stroke="var(${ok ? "--verde" : "--crista"})"><path d="${ok ? "M4 13l5 5L20 6" : "M12 4v10M12 19v.2"}"/></svg>`;
function telaFiscal() {
  const S = D.S, x = S.doc.find((d) => d.id === est.abrir), f = G.fiscal(S, hoje()), perto = S.doc.filter((d) => d.vence && G.diasEntre(hoje(), d.vence) <= 30).length, faltam = G.DOCUMENTOS.filter(([t]) => !S.doc.some((d) => d.nome === t));
  const quando = (d) => { if (!d.vence) return "sem data de vencimento"; const n = G.diasEntre(hoje(), d.vence); return n < 0 ? `<span class="estado aberto">venceu há ${G.dias(-n)}</span>` : n <= 30 ? `<span class="estado aberto">vence ${n ? "em " + G.dias(n) : "hoje"}</span>` : `vence em ${G.br(d.vence)}`; };
  return `<div class="so-celular">${voltarMais}</div><h1>${perto ? `${perto} documento${perto > 1 ? "s" : ""} para renovar` : "Fiscalização"}</h1>
  <div class="lado"><section><h2>Se o fiscal chegar hoje</h2><ul class="lista">${f.map((i) => `<li>${sinal(i.ok)}<a href="#${i.ir}">${esc(i.texto)}</a></li>`).join("")}</ul><div class="lin">${whats(G.textoFiscal(S, hoje()))}</div><p class="leve">Vai com as visitas, os tratamentos, as mortes do mês e os documentos.</p></section>
  <section><h2>Documentos guardados</h2><div>${S.doc.map((d) => `<div class="reg"><b>${esc(d.nome)}</b><span class="leve">${[d.orgao, d.numero && "nº " + d.numero].filter(Boolean).map(esc).join(", ")}${d.orgao || d.numero ? ", " : ""}${quando(d)}</span>${d.obs ? `<span>${esc(d.obs)}</span>` : ""}<div class="lin"><button class="sec" data-a="editar" data-id="${esc(d.id)}">Abrir</button></div></div>`).join("") || "<p>Nenhum. Anote os que a granja já tem e o sistema avisa 30 dias antes de vencer.</p>"}</div></section></div>
  <div class="lado"><form id="f-doc"><h2>${x ? "Corrigir documento" : "Anotar documento"}</h2>${!x && faltam.length ? `<div class="chips">${faltam.map(([t, o]) => `<button type="button" class="sec" data-a="ideiaDoc" data-t="${esc(t)}" data-o="${esc(o)}">${esc(t)}</button>`).join("")}</div>` : ""}${texto("d-nome", "Documento", x?.nome)}<div class="campos">${texto("d-orgao", "Quem emite", x?.orgao)}${texto("d-numero", "Número", x?.numero, "", 60)}${dataCampo("d-vence", "Vence em", x?.vence, "vazio, se não vence")}</div>${texto("d-obs", "Onde está guardado", x?.obs, "por exemplo: pasta azul do escritório", 200)}
  <div class="lin"><button type="submit">${x ? "Salvar correção" : "Guardar"}</button>${x ? '<button type="button" class="sec" data-a="cancelar">Cancelar</button>' : ""}${apagar(x)}</div></form>
  <section><h2>Quem fiscaliza o quê</h2><div>${ORGAOS.map(([n, t, tel, ht, site]) => `<div class="reg texto"><b>${n}</b><span>${t}</span>${tel || site ? `<span>${tel ? `<a href="${ht}">${tel}</a>` : ""}${tel && site ? ", " : ""}${site ? `<a href="${site}" target="_blank" rel="noopener">abrir o site</a>` : ""}</span>` : ""}</div>`).join("")}</div></section></div>
  <section class="texto"><h2>O que costumam olhar</h2><ul style="margin:0;padding-left:20px;display:grid;gap:8px;max-width:72ch">${REGRAS.map((r) => `<li>${r}</li>`).join("")}</ul><p class="leve">Resumo da <a href="https://www.adaf.am.gov.br/wp-content/uploads/2024/10/CARTILHA-PNSA-ADAF-Registro-de-Granjas-Avicolas-2024.pdf" target="_blank" rel="noopener">cartilha de registro de granjas</a>, que segue a IN 56/2007, e da <a href="https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port11792024Beneficiamentodeovos.pdf" target="_blank" rel="noopener">Portaria 1.179/2024</a>, lidas em dezembro de 2026. O que vale para esta granja, quem confirma é o veterinário responsável ou a IDARON.</p></section>`;
}

function telaFoto() {
  const dia = diaDoPainel(), com = G.GALINHEIROS.filter((l) => G.loteEm(D.S, l, dia)); est.fotoLocais = est.fotoLocais.filter((l) => com.includes(l));
  if (!com.length) return `<h1>Compartilhar foto</h1>${comecar()}`;
  return `<h1>Compartilhar foto</h1><div class="duas"><div class="pilha" style="gap:20px"><div class="lin"><button data-a="fotoCompartilhar" class="cresce">Compartilhar</button><button data-a="fotoBaixar" class="sec cresce">Baixar foto</button></div>
  <div class="lin"><button class="sec" data-a="diaMenos" aria-label="Dia anterior">‹</button><input type="date" id="painel-dia" value="${dia}" max="${hoje()}" aria-label="Dia" style="width:auto;flex:0 1 170px"><button class="sec" data-a="diaMais" aria-label="Próximo dia" ${dia >= hoje() ? "disabled" : ""}>›</button></div>
  <div class="chips">${[[1, "Só o dia"], [7, "7 dias"], [30, "30 dias"]].map(([k, t]) => `<label><input type="radio" name="foto-dias" id="foto-d-${k}" value="${k}" ${k === est.fotoDias ? "checked" : ""}><span>${t}</span></label>`).join("")}</div>
  <section><h2>De quais?</h2><div class="chips"><label><input type="checkbox" name="foto-l" id="foto-toda" value="" ${est.fotoLocais.length ? "" : "checked"}><span>Granja toda</span></label>${com.map((l) => `<label><input type="checkbox" name="foto-l" id="foto-l-${l}" value="${l}" ${est.fotoLocais.includes(l) ? "checked" : ""}><span>${l}</span></label>`).join("")}</div></section>
  ${D.S.cfg.precoCaixa && D.S.cfg.precoRacao ? `<label class="lin" style="display:flex"><input type="checkbox" class="sim" id="foto-din" ${est.fotoDinheiro ? "checked" : ""}> Mostrar o dinheiro na foto</label>` : ""}</div>
  <canvas id="foto" role="img" aria-label="Foto com os números, para mandar" style="width:100%;max-width:520px;height:auto;border:1px solid var(--linha);border-radius:12px"></canvas></div>`;
}

const linhagens = [...Object.entries(G.CURVAS).map(([k, x]) => [k, x.nome]), ["outra", "Outra ou não sei"]];
function telaLotes() {
  const S = D.S, l = est.loteLocal, atual = (x) => S.lotes.find((y) => y.local === x && !y.fim), vagos = G.LOCAIS.filter((x) => !atual(x));
  if (l) {
    const y = atual(l), velhos = S.lotes.filter((z) => z.local === l && z.fim);
    return `<div><button class="liso" data-a="lote" data-l="">‹ Todos os lotes</button></div><h1>${nomeLocal(l)}</h1><form id="f-lote" style="max-width:640px"><div class="campos">${campo("t-aves", "Quantas aves", mostra(y?.aves), "no dia em que começa a contar")}${dataCampo("l-inicio", "Contar a partir de", y?.inicio || hoje(), "hoje, se o lote já está aí", `max="${hoje()}"`)}${dataCampo("l-nasc", "Nascimento das aves", y?.nasc, "pode ser aproximado", `max="${hoje()}"`)}</div>${escolha("l-linhagem", "Linhagem", linhagens, y?.linhagem || "outra")}<div class="lin"><button type="submit">${y ? "Salvar correção" : "Cadastrar lote"}</button>${y ? '<button type="button" class="mau" data-a="encerrar">Encerrar lote hoje</button>' : ""}</div>${velhos.length ? `<p class="leve">Lotes anteriores: ${velhos.map((z) => `${G.br(z.inicio)} a ${G.br(z.fim)}, ${fmt(z.aves)} aves`).join("; ")}</p>` : ""}</form>`;
  }
  const g = (x) => { const y = atual(x); return `<button class="g ${y ? "" : "falta"}" id="t-${x}" data-a="lote" data-l="${x}" aria-label="${nomeLocal(x)}: ${y ? fmt(y.aves) + " aves" : "sem lote"}"><span><b>${x}</b>${y ? fmt(y.aves) : "–"}</span></button>`; };
  const f = (b) => `<div class="fila"><h3>${b.nome}</h3><div>${b.locais.map(g).join("")}</div></div>`, [b, a, c, p] = G.BLOCOS;
  return `${voltarMais}<div class="pilha"><h1>Lotes</h1><p>Toque em um galinheiro para cadastrar ou corrigir as aves dele.</p></div><div class="mapa"><div class="casas">${f(b)}${f(a)}<div class="canto">${f(c)}${f(p)}</div></div></div>
  ${vagos.length ? `<form id="f-todos"><h2>Cadastrar vários de uma vez</h2><p>Escreva só o número de aves. Idade e linhagem você completa depois.</p><div class="campos" style="grid-template-columns:repeat(auto-fill,minmax(84px,1fr))">${vagos.map((x) => campo("v-" + x, x, "")).join("")}</div><div><button type="submit">Cadastrar os preenchidos</button></div></form>` : ""}`;
}

function telaRacao() {
  const S = D.S, r = G.racao(S, hoje()), x = S.rac.find((c) => c.id === est.abrir), i = S.cfg.racaoInicial;
  return `${voltarMais}<h1>${!r ? "Quanta ração há hoje?" : r.dias != null ? (r.dias < 1 ? "Pela conta, a ração acabou" : `Ração para ${r.dias} dia${r.dias > 1 ? "s" : ""}`) : `${fmt(r.kg)} kg de ração`}</h1>${r ? `<div class="nums">${num(fmt(r.kg) + " <small>kg</small>", "em estoque, pela conta")}${num(r.porDia ? fmt(r.porDia) + " <small>kg</small>" : "–", "por dia, na última semana")}</div>` : ""}
  <div class="duas"><form id="f-rac"><h2>${x ? "Corrigir entrada" : "Entrou ração"}</h2><div class="campos">${dataCampo("r-data", "Dia", x?.data || hoje(), "", `max="${hoje()}"`)}${campo("r-kg", "Quantidade (kg)", mostra(x?.kg))}${campo("r-valor", "Custo (R$)", mostra(x?.valor || ""))}${texto("r-forn", "Fábrica ou fornecedor", x ? x.fornecedor : S.rac[0]?.fornecedor || "Nossa fábrica")}</div><div class="lin"><button type="submit">${x ? "Salvar correção" : "Registrar entrada"}</button>${x ? '<button type="button" class="sec" data-a="cancelar">Cancelar</button>' : ""}${apagar(x)}</div>
  <div>${S.rac.slice(0, 20).map((c) => `<div class="reg"><b>${G.br(c.data)}, ${fmt(c.kg)} kg</b><span class="leve">${c.valor ? `R$ ${fmt(c.valor, 2)} (R$ ${fmt(c.valor / c.kg, 2)} por kg)` : "sem valor"}${c.fornecedor ? ", " + esc(c.fornecedor) : ""}</span><div class="lin"><button type="button" class="sec" data-a="editar" data-id="${esc(c.id)}">Abrir</button></div></div>`).join("")}</div></form>
  <form id="f-contagem"><h2>Contar de novo</h2><p>Quando medir a ração de verdade, escreva aqui. A conta recomeça deste dia, antes do trato.</p><div class="campos">${dataCampo("q-data", "Dia da contagem", hoje(), "", `max="${hoje()}"`)}${campo("q-kg", "Ração que havia (kg)", "")}</div><div><button type="submit" class="sec">Salvar contagem</button></div>${i ? `<p class="leve">Última contagem: ${fmt(i.kg)} kg em ${G.br(i.data)}.</p>` : ""}</form></div>`;
}

function telaVisitas() {
  const S = D.S, x = S.vis.find((v) => v.id === est.abrir);
  return `${voltarMais}<div class="pilha"><h1>Visitas</h1><p>A regra do Ministério da Agricultura (IN 56/2007) pede controle de pessoas e veículos que entram, com registro guardado por 2 anos.</p></div><div class="duas"><form id="f-vis"><h2>${x ? "Corrigir visita" : "Registrar entrada"}</h2><div class="campos">${dataCampo("i-data", "Dia", x?.data || hoje(), "", `max="${hoje()}"`)}${texto("i-nome", "Nome ou empresa", x?.nome)}${texto("i-placa", "Placa do veículo", x?.placa, "", 12)}${texto("i-origem", "De onde veio", x?.origem)}</div>${texto("i-motivo", "Motivo", x?.motivo)}<label class="lin" style="display:flex"><input type="checkbox" class="sim" id="i-aves" ${x?.aves ? "checked" : ""}> Esteve com outras aves nos últimos dias</label><label class="lin" style="display:flex"><input type="checkbox" class="sim" id="i-desinf" ${x?.desinfetado ? "checked" : ""}> Veículo foi desinfetado</label><div class="lin"><button type="submit">${x ? "Salvar correção" : "Registrar"}</button>${x ? '<button type="button" class="sec" data-a="cancelar">Cancelar</button>' : ""}${apagar(x)}</div></form>
  <section><h2>Últimas entradas</h2><div>${S.vis.slice(0, 60).map((v) => `<div class="reg"><b>${G.br(v.data)}, ${esc(v.nome)}</b><span>${[v.motivo, v.placa, v.origem].filter(Boolean).map(esc).join(", ")}</span>${v.aves ? "<span>Esteve com outras aves</span>" : ""}<div class="lin"><button class="sec" data-a="editar" data-id="${esc(v.id)}">Abrir</button></div></div>`).join("") || "<p>Nenhuma visita registrada.</p>"}</div></section></div>`;
}

function telaAjustes() {
  const c = D.S.cfg, L = { ...G.LIMITES, ...(c.limites || {}) };
  return `${voltarMais}<h1>Ajustes</h1><form id="f-cfg" style="gap:28px;max-width:720px"><fieldset><legend>Preços</legend><div class="campos">${campo("m-racao", "Ração (R$ por kg)", mostra(c.precoRacao))}${campo("m-caixa", "Caixa de comercial (R$)", mostra(c.precoCaixa), "360 ovos, preço médio")}${campo("m-sujo", "Caixa de sujos (R$)", mostra(c.precoSujo), "360 ovos")}</div></fieldset>
  <fieldset><legend>Quando avisar</legend><div class="campos">${campo("m-queda", "Queda da produção (pontos)", mostra(L.queda))}${campo("m-mortalidade", "Mortes no dia (%)", mostra(L.mortalidade))}${campo("m-ruins", "Ovos sujos (%)", mostra(L.ruins))}${campo("m-variacao", "Mudança na ração (%)", mostra(L.racao))}${campo("m-agua", "Mudança na água (%)", mostra(L.agua))}${campo("m-calor", "Calor (°C)", mostra(L.calor))}${campo("m-curva", "Produção abaixo do guia (pontos)", mostra(L.curva))}</div><p class="leve">São um ponto de partida. Acerte com o veterinário ou técnico da granja.</p></fieldset>
  <fieldset><legend>Contato da granja <small>aparece para quem tem conta</small></legend><div class="campos">${texto("m-cnome", "Nome", c.contato?.nome)}${texto("m-ctel", "WhatsApp, com DDD", c.contato?.tel, "", 30)}${texto("m-cemail", "E-mail", c.contato?.email)}</div></fieldset><div><button type="submit">Salvar ajustes</button></div></form>`;
}

function graficos() {
  for (const svg of document.querySelectorAll("svg[data-graf]")) {
    const { graf: l, dia: fim, medida = "postura" } = svg.dataset, n = Number(svg.dataset.n) || 30, [, un, casas] = MEDIDAS[medida], W = svg.clientWidth || 600, H = 220, pts = G.serie(D.S, l, fim, n, medida), faixa = [];
    svg.pontos = null;
    if (!pts.length) { svg.innerHTML = '<text x="0" y="30">Nada lançado neste período.</text>'; continue; }
    if (l !== "granja" && medida === "postura") for (let i = 0; i < n; i++) { const c = G.calcular(D.S, l, G.somaDias(fim, i - n + 1)), e = c.lote && G.esperado(c.lote.linhagem, c.semana); if (e) faixa.push([i, e.min, e.max]); }
    const { a, b, passo } = G.escala([...pts.map((p) => p.v), ...faixa.flatMap((f) => [f[1], f[2]])], un === "%" ? 5 : 2, medida === "mortas");
    const x = (i) => 44 + (i / (n - 1)) * (W - 108), y = (v) => H - 28 - ((v - a) / (b - a)) * (H - 58), curto = (d) => G.br(d).slice(0, 5);
    let s = "", ant = -9;
    for (let v = a; v <= b; v += passo) s += `<line x1="44" x2="${W - 64}" y1="${y(v)}" y2="${y(v)}" stroke="var(--linha)"/><text x="0" y="${y(v) + 5}">${fmt(v)}${un === "%" ? "%" : ""}</text>`;
    if (faixa.length > 1) s += `<path d="M${faixa.map((f) => `${x(f[0])},${y(f[2])}`).join("L")}L${[...faixa].reverse().map((f) => `${x(f[0])},${y(f[1])}`).join("L")}Z" fill="light-dark(#ffe9ad,#4a3412)"/>`;
    const linha = pts.map((p) => { const m = p.i - ant > 1 ? "M" : "L"; ant = p.i; return `${m}${x(p.i)},${y(p.v)}`; }).join(""), u = pts.at(-1);
    // Dia sozinho, sem vizinho lançado, não forma linha: vira ponto.
    const soltos = pts.filter((p, k) => pts[k - 1]?.i !== p.i - 1 && pts[k + 1]?.i !== p.i + 1).map((p) => `<circle cx="${x(p.i)}" cy="${y(p.v)}" r="3" fill="var(--telha)"/>`).join("");
    s += `<path d="${linha}" fill="none" stroke="var(--telha)" stroke-width="3" stroke-linejoin="round"/>${soltos}<circle cx="${x(u.i)}" cy="${y(u.v)}" r="5.5" fill="var(--crista)"/><text x="${x(u.i) + 9}" y="${y(u.v) + 5}" style="fill:var(--ink);font-weight:600">${fmt(u.v, casas)}${un}</text><text x="44" y="${H - 6}">${curto(G.somaDias(fim, 1 - n))}</text><text x="${W - 64}" y="${H - 6}" text-anchor="end">${curto(fim)}</text><g></g>`;
    svg.innerHTML = s;
    svg.pontos = pts.map((p) => ({ x: x(p.i), y: y(p.v), texto: `${curto(p.dia)}: ${fmt(p.v, casas)}${un}` }));
  }
}
// Mostra o valor do dia mais perto do dedo ou do mouse.
function marcar(svg, px) {
  if (!svg.pontos) return;
  const X = px - svg.getBoundingClientRect().left, p = svg.pontos.reduce((m, q) => (Math.abs(q.x - X) < Math.abs(m.x - X) ? q : m)), W = svg.clientWidth, lado = p.x < 90 ? "start" : p.x > W - 90 ? "end" : "middle";
  svg.lastElementChild.innerHTML = `<line x1="${p.x}" x2="${p.x}" y1="22" y2="192" stroke="var(--leve)" stroke-dasharray="3 3"/><circle cx="${p.x}" cy="${p.y}" r="5" fill="var(--ink)"/><text x="${p.x}" y="14" text-anchor="${lado}" style="fill:var(--ink);font-weight:600">${p.texto}</text>`;
}

// ---------- Conta e pessoas ----------
const conta = (id, rotulo, tipo, auto, dica = "") => `<label for="${id}">${rotulo}<input id="${id}" type="${tipo}" autocomplete="${auto}" ${tipo === "text" && id.endsWith("usuario") ? 'autocapitalize="none" spellcheck="false"' : ""} maxlength="100">${dica ? `<small>${dica}</small>` : ""}</label>`;
const REGRA = "pelo menos 8 letras ou números", DICA = "sem espaço nem acento, por exemplo: joao";
const telaAbrindo = () => "<h1>Granja em dia</h1><p>Abrindo os dados…</p>";
const telaEntrar = () => `<form id="f-entrar" style="max-width:420px;margin:2vh auto 0;width:100%"><h1>Granja em dia</h1>${D.motivo ? `<div class="caixa">${esc(D.motivo)}</div>` : ""}${conta("k-usuario", "Usuário", "text", "username")}${conta("k-senha", "Senha", "password", "current-password")}<button type="submit">Entrar</button><p class="leve">Esqueceu a senha? O dono da granja faz outra para você em Mais, Pessoas.</p></form>`;
const telaComecar = () => `<form id="f-comecar" style="max-width:460px;margin:2vh auto 0;width:100%"><h1>Criar a conta do dono</h1><p>Esta é a primeira conta. O dono vê tudo e cria a conta dos outros. Depois dela, ninguém de fora consegue criar outra.</p>${conta("k-nome", "Seu nome", "text", "name")}${conta("k-usuario", "Usuário para entrar", "text", "username", DICA)}${conta("k-senha", "Senha", "password", "new-password", REGRA)}${conta("k-senha2", "Senha de novo", "password", "new-password")}<button type="submit">Criar e entrar</button><p class="leve">Guarde bem esta senha. Se só existir um dono e ele esquecer, ninguém consegue abrir pela tela.</p></form>`;
const telaSenha = () => `${voltarMais}<form id="f-senha" style="max-width:420px"><h1>Trocar minha senha</h1>${conta("k-atual", "Senha atual", "password", "current-password")}${conta("k-senha", "Senha nova", "password", "new-password", REGRA)}${conta("k-senha2", "Senha nova de novo", "password", "new-password")}<button type="submit">Trocar</button></form>`;
function telaPessoas() {
  const p = est.pessoas;
  return `${voltarMais}<h1>Pessoas</h1><div class="duas"><section><h2>Quem pode entrar</h2>${!p ? "<p>Abrindo…</p>" : `<div>${p.map((x) => `<div class="reg"><b>${esc(x.nome)}${x.ativo ? "" : " (sem acesso)"}</b><span class="leve">${esc(x.usuario)}, ${x.papel === "dono" ? "dono" : "funcionário"}</span>${x.usuario === D.eu.usuario ? "" : est.senhaDe === x.usuario ? `<form id="f-novasenha">${conta("k-senha", `Senha nova de ${esc(x.nome)}`, "password", "new-password", REGRA)}<div class="lin"><button type="submit">Salvar senha</button><button type="button" class="sec" data-a="senhaDe" data-u="">Cancelar</button></div></form>` : `<div class="lin"><button class="sec" data-a="senhaDe" data-u="${esc(x.usuario)}">Fazer senha nova</button><button class="${x.ativo ? "mau" : "sec"}" data-a="acesso" data-u="${esc(x.usuario)}" data-v="${x.ativo ? "" : 1}">${x.ativo ? "Tirar o acesso" : "Devolver o acesso"}</button></div>`}</div>`).join("")}</div>`}</section>
  <form id="f-pessoa"><h2>Nova pessoa</h2>${conta("k-nome", "Nome", "text", "off")}${conta("k-usuario", "Usuário para entrar", "text", "off", DICA)}${conta("k-novasenha", "Senha", "text", "off", REGRA + ". Anote e passe para a pessoa")}${escolha("k-papel", "O que pode fazer", [["funcionario", "Funcionário: só lança e anota"], ["dono", "Dono: vê e muda tudo"]], "funcionario")}<p class="leve">O funcionário não vê preços, cargas, estoque, análise nem documentos.</p><button type="submit">Criar conta</button></form></div>`;
}
const NOMES = { dia: "Dia", cfg: "Ajustes", lotes: "Lote", cargas: "Carga", oco: "Chamado", trat: "Tratamento", tar: "Tarefa", rac: "Entrada de ração", vis: "Visita", doc: "Documento" };
const CAMPOS = { ovos: "ovos", sujos: "sujos", mortas: "mortas", racao: "ração", agua: "água", retiradas: "retiradas", tmax: "máxima", tmin: "mínima", pesoOvo: "peso do ovo", aves: "aves", inicio: "começo", fim: "fim", nasc: "nascimento", linhagem: "linhagem", valor: "valor", pago: "pago", kg: "kg", precoRacao: "preço da ração", precoCaixa: "caixa de comercial", precoSujo: "caixa de sujos", texto: "texto", resolvido: "resolvido", feito: "feito", data: "dia", produto: "produto", carencia: "carência", comercial: "comercial", sujo: "sujo", andamento: "começou em", resp: "quem cuida", solucao: "solução", nf: "nota", vence: "vence em", numero: "número", orgao: "quem emite", obs: "observação" };
const valor = (v) => v == null || v === "" ? "vazio" : v === true ? "sim" : v === false ? "não" : typeof v === "number" ? fmt(v, v % 1 ? 2 : 0) : typeof v === "object" ? "mudou" : /^\d{4}-\d\d-\d\d$/.test(v) ? G.br(v) : String(v).slice(0, 80);
function telaHistorico() {
  const h = est.historico, linha = (x) => {
    const a = JSON.parse(x.antes || "null"), d = JSON.parse(x.depois || "null"), r = d || a || {}, [l, dia] = x.id.split("_");
    const oque = x.t === "dia" ? `${l}, ${G.br(dia)}` : [r.local, r.titulo || r.produto || r.nome || r.cidade || r.tipo || (r.data && G.br(r.data))].filter(Boolean).join(", ");
    const ks = [...new Set([...Object.keys(a || {}), ...Object.keys(d || {})])].filter((k) => k !== "em" && JSON.stringify(a?.[k]) !== JSON.stringify(d?.[k]) && (a || CAMPOS[k]));
    const txt = !d ? "Apagou" : ks.map((k) => a ? `${CAMPOS[k] || k}: ${valor(a[k])} → ${valor(d[k])}` : `${CAMPOS[k]}: ${valor(d[k])}`).join("; ") || (a ? "Salvou sem mudar" : "Criou"), q = new Date(x.quando);
    return `<div class="reg"><b>${NOMES[x.t]}${oque ? ": " + esc(oque) : ""}</b><span>${esc(txt)}</span><span class="leve">${esc(x.por)}, ${q.toLocaleDateString("pt-BR")} às ${q.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</span></div>`;
  };
  return `${voltarMais}<div class="pilha"><h1>Quem mexeu</h1><p>As últimas 200 mudanças, da mais nova para a mais velha.</p></div><div style="max-width:720px">${!h ? "<p>Abrindo…</p>" : h.map(linha).join("") || "<p>Nada foi lançado ainda.</p>"}</div>`;
}

globalThis.Telas = {
  dono, contas: { abrindo: telaAbrindo, entrar: telaEntrar, comecar: telaComecar }, soDono: ["ovos", "cargas", "analise", "fiscalizacao", "lotes", "racao", "ajustes", "pessoas", "historico"],
  est, hoje, esc, folhaPapel, jaResolveu, diaDoPainel, graficos, marcar, telaGalinheiro,
  // endereço: [função, item do menu]
  mapa: { hoje: [telaHoje, "hoje"], lancar: [() => telaLancar("lancar"), "lancar"], folha: [() => telaLancar("folha"), "lancar"], chamados: [telaChamados, "chamados"], tratamentos: [telaTratamentos, "chamados"], tarefas: [telaTarefas, "chamados"], ovos: [telaOvos, "ovos"], cargas: [telaCargas, "ovos"], mais: [telaMais, "mais"], analise: [telaAnalise, "analise"], fiscalizacao: [telaFiscal, "fiscalizacao"], foto: [telaFoto, "mais"], lotes: [telaLotes, "mais"], racao: [telaRacao, "mais"], visitas: [telaVisitas, "mais"], ajustes: [telaAjustes, "mais"], senha: [telaSenha, "mais"], pessoas: [telaPessoas, "mais"], historico: [telaHistorico, "mais"] },
};
}
