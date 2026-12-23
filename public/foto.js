// Desenha a foto (PNG) da granja ou de alguns galinheiros, para mandar no WhatsApp.
{
const G = Granja, { fmt } = G, W = 1080, M = 48;
const COR = { azul: "#2f3190", vermelho: "#e31e27", amarelo: "#ffc93a", tinta: "#17193d", leve: "#565a78", linha: "#dcdfee", urgente: "#d3141d", telhado: "#2f3190", faixa: "#d5e8c4", pasto: "#dfeecf", vazio: "#cfdcc4" };
const C = "Archivo,system-ui,sans-serif", T = C; // T: títulos e números, na largura maior
const pc = (v) => v == null ? "–" : fmt(v, 1) + "%", rs = (v) => v == null ? "–" : `${v < 0 ? "−" : ""}R$ ${fmt(Math.abs(v))}`, curto = (d) => G.br(d).slice(0, 5);

// A logo vem do desenho que já está na página, e a grama é riscada folha por folha.
function logo(c, x, y, larg) {
  const e = larg / 4040; c.save(); c.translate(x, y); c.scale(e, e); c.translate(-280, 1318); c.scale(1, -1);
  document.querySelectorAll("#logo path").forEach((p, i) => { c.fillStyle = i ? COR.vermelho : COR.azul; c.fill(new Path2D(p.getAttribute("d"))); }); c.restore();
}
function grama(c, x, base, larg, alt) {
  let s = 5; const acaso = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const [cor, k] of [["#8fbf6a", 1], ["#5aa33f", 0.85], ["#3c8a2e", 0.62]]) {
    c.fillStyle = cor; c.beginPath();
    for (let i = x; i < x + larg; i += 7) { const h = alt * k * (0.45 + acaso() * 0.55), t = (acaso() - 0.5) * 20, b = 3 + acaso() * 2; c.moveTo(i - b, base); c.quadraticCurveTo(i + t * 0.3, base - h * 0.55, i + t, base - h); c.quadraticCurveTo(i + b + t * 0.3, base - h * 0.5, i + b, base); }
    c.fill();
  }
}

function pintar(c, S, { locais, dias, fim, dinheiro, hoje, demo }) {
  const toda = !locais.length, ls = toda ? G.GALINHEIROS.filter((l) => G.loteEm(S, l, fim)) : G.GALINHEIROS.filter((l) => locais.includes(l)), um = ls.length === 1 ? ls[0] : null, ini = G.somaDias(fim, 1 - dias);
  const linhas = G.periodo(S, fim, dias).filter((x) => ls.includes(x.local)), por = Object.fromEntries(linhas.map((x) => [x.local, x])), s = (k) => linhas.reduce((t, x) => t + (x[k] || 0), 0), razao = (a, b, k = 1) => s(b) ? (s(a) / s(b)) * k : null;
  let y = 0;
  const txt = (t, x, yy, { f = 28, n = 400, cor = COR.tinta, a = "left", fam = C, max } = {}) => { if ("fontStretch" in c) c.fontStretch = fam && n >= 700 ? "semi-expanded" : "normal"; c.font = `${n} ${f}px ${fam}`; c.fillStyle = cor; c.textAlign = a; while (max && f > 16 && c.measureText(t).width > max) c.font = `${n} ${--f}px ${fam}`; c.fillText(t, x, yy); };
  const quebrar = (t, larg) => { const r = [""]; for (const p of String(t).split(/\s+/)) { const j = r.at(-1) ? r.at(-1) + " " + p : p; if (c.measureText(j).width > larg && r.at(-1)) r.push(p); else r[r.length - 1] = j; } return r; };
  const titulo = (t) => { y += 66; txt(t, M, y, { f: 40, n: 700, fam: T }); y += 22; };
  const risco = (yy, cor = COR.linha) => { c.fillStyle = cor; c.fillRect(M, yy, W - 2 * M, 2); };

  c.fillStyle = "#fff"; c.fillRect(0, 0, W, 6000);
  logo(c, W - M - 410, 34, 410); grama(c, 0, 186, W, 34); c.fillStyle = COR.azul; c.fillRect(0, 186, W, 6);
  txt(um ? `Galinheiro ${um}` : toda ? "Granja toda" : `Galinheiros ${ls.join(", ")}`, M, 88, { f: 56, n: 700, cor: COR.azul, max: W - 2 * M - 440 });
  const sem = um && G.calcular(S, um, fim).semana;
  txt((dias === 1 ? G.br(fim) : `${curto(ini)} a ${G.br(fim)}, ${dias} dias`) + (sem != null && um ? `, ${sem} semanas de vida` : "") + (demo ? " (exemplo, dados inventados)" : ""), M, 136, { f: 32, n: 500, max: W - 2 * M - 440 });
  y = 196;

  // Números grandes, três por linha
  const g = razao("racao", "avesRacao", 1000), nums = [
    [fmt(s("ovos") / 360, s("ovos") % 360 ? 1 : 0), "caixas de ovos", `${fmt(s("ovos"))} ovos`], um && dias === 1 ? [pc(G.tendencia(S, um, fim)?.v), "de produção", "média de 3 dias"] : dias === 1 ? [pc(G.tendenciaGranja(S, fim, ls)), "de produção", "média de 3 dias"] : [pc(razao("ovos", "avesDia", 100)), "de produção", ""], [fmt(s("mortas")), "aves mortas", ""],
    [fmt(s("ruins") / 360, 1), "caixas de sujos", s("ovos") ? `${pc((s("ruins") / s("ovos")) * 100)} dos ovos` : ""], [fmt(s("racao")) + " kg", "de ração", g ? `${fmt(g)} g por ave` : ""], [fmt(ls.reduce((t, l) => t + (G.calcular(S, l, fim).aves || 0), 0)), "aves vivas", ""],
    ...(dinheiro && linhas.some((x) => x.sobra != null) ? [[rs(s("venda")), "valem os ovos", ""], [rs(s("custo")), "gastos com ração", ""], [rs(s("sobra")), "sobram depois da ração", ""]] : []),
  ], lc = (W - 2 * M) / 3;
  nums.forEach(([v, r, d], i) => { const x = M + (i % 3) * lc, yy = y + 88 + Math.floor(i / 3) * 154; txt(v, x, yy, { f: 64, n: 700, fam: T, max: lc - 20 }); txt(r, x, yy + 38, { f: 29, max: lc - 14 }); txt(d, x, yy + 72, { f: 26, cor: COR.leve }); });
  y += 40 + (nums.length / 3) * 154;

  // Os galpões, na posição real
  if (!um) {
    const filas = toda ? [[G.BLOCOS[0].locais], [G.BLOCOS[1].locais], [G.BLOCOS[2].locais, G.BLOCOS[3].locais]] : [0, 9, 18].map((i) => [ls.slice(i, i + 9)]).filter((f) => f[0].length);
    const p = 24, cel = (W - 2 * M - 2 * p) / 9, alt = 138, h = filas.length * alt + 2 * p - 14, larg = toda ? W - 2 * M : Math.min(9, ls.length) * cel + 2 * p;
    y += 14; c.fillStyle = COR.pasto; c.beginPath(); c.roundRect(M, y, larg, h + 26, 12); c.fill(); c.save(); c.clip(); grama(c, M, y + h + 26, larg, 32); c.restore();
    filas.forEach((f, k) => {
      let x = M + p; const yy = y + p + k * alt;
      f.forEach((b, j) => { if (j) x += cel; for (const l of b) {
        const k2 = G.calcular(S, l, fim), v = l[0] === "P" ? null : por[l], n = dias === 1 && k2.r ? Math.max(0, ...G.avisos(S, l, fim).map((a) => a.nivel)) : 0, tem = l[0] === "P" ? k2.r : v, letra = n > 1 ? "#fff" : COR.tinta, p3 = v && (dias === 1 ? G.tendencia(S, l, fim)?.v : v.postura);
        c.globalAlpha = tem ? 1 : 0.45; c.fillStyle = COR.telhado; c.beginPath(); c.moveTo(x + cel / 2, yy); c.lineTo(x + cel, yy + 34); c.lineTo(x, yy + 34); c.fill(); c.globalAlpha = 1;
        c.fillStyle = n > 1 ? COR.urgente : n ? COR.amarelo : tem ? "#fff" : COR.vazio; c.fillRect(x + 5, yy + 34, cel - 10, 82);
        txt(l + (n ? "!" : ""), x + cel / 2, yy + 71, { f: 34, n: 700, fam: T, a: "center", cor: letra });
        txt(!k2.lote ? "–" : !tem ? "falta" : l[0] === "P" ? "ok" : p3 != null ? fmt(p3) + "%" : "ok", x + cel / 2, yy + 104, { f: 27, a: "center", cor: letra });
        x += cel;
      } });
    });
    y += h + 66; txt(`O número é a produção${dias === 1 ? ", na média de 3 dias. Amarelo pede atenção e vermelho é urgente." : "."}`, M, y, { f: 25, cor: COR.leve }); y += 4;
  }

  // Gráfico
  const nd = Math.max(30, dias), pts = G.serie(S, um || (toda ? "granja" : ls), fim, nd, "postura");
  if (pts.length > 1) {
    titulo(`Produção em ${nd} dias`);
    const faixa = []; if (um) for (let i = 0; i < nd; i++) { const k = G.calcular(S, um, G.somaDias(fim, i - nd + 1)), e = k.lote && G.esperado(k.lote.linhagem, k.semana); if (e) faixa.push([i, e.min, e.max]); }
    const { a, b, passo } = G.escala([...pts.map((p) => p.v), ...faixa.flatMap((f) => [f[1], f[2]])], 5), topo = y + 14, hh = 260, X = (i) => M + 84 + (i / (nd - 1)) * (W - 2 * M - 210), Y = (v) => topo + hh - ((v - a) / (b - a)) * hh;
    if (faixa.length > 1) { c.fillStyle = COR.faixa; c.beginPath(); faixa.forEach((f) => c.lineTo(X(f[0]), Y(f[2]))); [...faixa].reverse().forEach((f) => c.lineTo(X(f[0]), Y(f[1]))); c.fill(); }
    for (let v = a; v <= b; v += passo) { c.fillStyle = COR.linha; c.fillRect(X(0), Y(v), X(nd - 1) - X(0), 2); txt(fmt(v) + "%", M, Y(v) + 9, { f: 26, cor: COR.leve }); }
    c.strokeStyle = COR.azul; c.lineWidth = 6; c.lineJoin = "round"; c.beginPath(); pts.forEach((p, i) => (i && pts[i - 1].i === p.i - 1 ? c.lineTo(X(p.i), Y(p.v)) : c.moveTo(X(p.i), Y(p.v)))); c.stroke();
    const u = pts.at(-1); c.fillStyle = COR.vermelho; c.beginPath(); c.arc(X(u.i), Y(u.v), 10, 0, 7); c.fill(); txt(pc(u.v), X(u.i) + 20, Y(u.v) + 11, { f: 32, n: 700, fam: T });
    y = topo + hh + 38; txt(curto(G.somaDias(fim, 1 - nd)), X(0), y, { f: 26, cor: COR.leve }); txt(curto(fim), X(nd - 1), y, { f: 26, cor: COR.leve, a: "right" });
  }

  // Tabela: um galinheiro mostra os dias; vários mostram um por linha
  const comS = !um && dinheiro && linhas.some((x) => x.sobra != null), cab = [um ? "Dia" : "Local", ...(um ? [] : ["Aves"]), "Caixas", "Sujos", "Produção", "Mortas", "Ração kg", ...(comS ? ["Sobra R$"] : [])], corpo = [];
  if (um) for (let i = 0; i < Math.max(7, dias); i++) { const d = G.somaDias(fim, -i), k = G.calcular(S, um, d); if (k.r) corpo.push([curto(d), k.r.ovos != null ? fmt(k.r.ovos / 360, 1) : "–", k.r.sujos != null ? fmt(k.r.sujos / 360, 1) : "–", pc(G.tendencia(S, um, d)?.v), fmt(k.r.mortas), fmt(k.r.racao)]); }
  else for (const l of ls) { const x = por[l]; corpo.push(x ? [l, fmt(x.aves), fmt(x.ovos / 360, 1), fmt(x.ruins / 360, 1), pc(dias === 1 ? G.tendencia(S, l, fim)?.v : x.postura), fmt(x.mortas), fmt(x.racao), ...(comS ? [x.sobra == null ? "–" : rs(x.sobra).replace("R$ ", "")] : [])] : [l, fmt(G.calcular(S, l, fim).aves), "", "falta lançar"]); }
  if (corpo.length) {
    titulo(um ? "Dia a dia" : "Cada galinheiro");
    const lx = (W - 2 * M - 90) / (cab.length - 1), px = (i) => i ? M + 90 + i * lx : M;
    y += 26; cab.forEach((t, i) => txt(t, px(i), y, { f: 26, n: 600, cor: COR.leve, a: i ? "right" : "left" })); y += 14; risco(y);
    for (const l of corpo) { y += 40; l.forEach((t, i) => txt(t, px(i), y, { f: 29, n: i ? 400 : 700, a: i ? "right" : "left", cor: t === "falta lançar" ? COR.urgente : COR.tinta })); y += 14; risco(y); }
  }

  // O que pede atenção no dia
  if (dias === 1) {
    const p = G.pendencias(S, fim, hoje).filter((x) => !["tarefas", "racao", "cargas", "fiscalizacao"].includes(x.ir) && (x.local ? ls.includes(x.local) || (toda && x.local[0] === "P") : toda));
    if (p.length) {
      titulo("Atenção"); y += 8;
      for (const x of p.slice(0, 10)) {
        c.font = `400 30px ${C}`; const t = quebrar(x.texto, W - 2 * M - 130);
        c.fillStyle = x.nivel > 1 ? COR.urgente : COR.amarelo; c.beginPath(); c.roundRect(M, y, 104, 50, 10); c.fill();
        txt(x.local || "Geral", M + 52, y + 36, { f: 30, n: 700, fam: T, a: "center", cor: x.nivel > 1 ? "#fff" : COR.tinta });
        t.forEach((z, i) => txt(z, M + 130, y + 36 + i * 38, { f: 30 })); y += 28 + t.length * 38;
      }
      if (p.length > 10) { y += 24; txt(`E mais ${p.length - 10}.`, M, y, { f: 28, cor: COR.leve }); }
    }
  }
  if (!linhas.length) { y += 60; txt("Nada lançado neste período.", M, y, { f: 32 }); }
  y += 58; txt("Granja em dia, controle da Granja Presidente", M, y, { f: 25, cor: COR.leve });
  return y + 34;
}

// Desenha numa tela grande e recorta na altura certa. Devolve o PNG pronto.
async function fazer(alvo, S, op) {
  try { await Promise.race([Promise.all([`400 30px ${C}`].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 1500))]); } catch { }
  const t = document.createElement("canvas"); t.width = W; t.height = 6000;
  const h = Math.ceil(pintar(t.getContext("2d"), S, op));
  alvo.width = W; alvo.height = h; alvo.getContext("2d").drawImage(t, 0, 0); t.width = t.height = 0;
  return new Promise((r) => alvo.toBlob(r, "image/png"));
}
globalThis.Foto = { fazer };
}
