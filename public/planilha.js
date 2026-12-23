// Monta um arquivo de Excel (.xlsx) de verdade, com abas, datas e números. Não mexe na tela.
(function (raiz) {
  const G = raiz.Granja || require("./logica.js");
  // Estilos: 0 texto, 1 título, 2 data, 3 inteiro, 4 uma casa, 5 reais, 6 quadro para escrever, 7 nome no quadro, 8 duas casas
  const ESTILOS = `<numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;R$&quot;\\ #,##0.00"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF2B1608"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="9">${[
    'numFmtId="0"', 'numFmtId="0" fontId="2" fillId="2" applyFont="1" applyFill="1"', 'numFmtId="14" applyNumberFormat="1"', 'numFmtId="3" applyNumberFormat="1"',
    'numFmtId="165" applyNumberFormat="1"', 'numFmtId="164" applyNumberFormat="1"', 'numFmtId="0" borderId="1" applyBorder="1"', 'numFmtId="0" fontId="1" borderId="1" applyFont="1" applyBorder="1"', 'numFmtId="4" applyNumberFormat="1"',
  ].map((x, i) => i === 1 || i === 7 ? `<xf ${x} applyAlignment="1"><alignment wrapText="1" vertical="center"/></xf>` : `<xf ${x}/>`).join("")}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>`.replace('count="1"><numFmt ', 'count="2"><numFmt numFmtId="165" formatCode="#,##0.0"/><numFmt ');
  const esc = (t) => String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const col = (i) => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : "") + String.fromCharCode(65 + (i % 26));
  const serial = (d) => G.diasEntre("1899-12-30", d);

  function celula(v, s, ref) {
    if (v == null || v === "") return s === 6 || s === 7 ? `<c r="${ref}" s="${s}"/>` : "";
    if (s === 2) return `<c r="${ref}" s="2"><v>${serial(v)}</v></c>`;
    if (typeof v === "number") return Number.isFinite(v) ? `<c r="${ref}" s="${s}"><v>${v}</v></c>` : "";
    return `<c r="${ref}" s="${s === 1 || s === 6 || s === 7 ? s : 0}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
  }
  // aba: { nome, colunas: [[título, largura, estilo]], linhas, folha }
  function xmlAba(a) {
    const n = a.colunas.length, linha = (vs, r, est) => `<row r="${r}"${a.folha && r > 2 ? ' ht="27" customHeight="1"' : ""}>${vs.map((v, i) => celula(v, est ?? a.colunas[i][2] ?? 0, col(i) + r)).join("")}</row>`;
    const topo = a.folha ? 2 : 1, corpo = [...(a.folha ? [linha([a.folha], 1, 0)] : []), linha(a.colunas.map((c) => c[0]), topo, 1), ...a.linhas.map((l, i) => linha(l, i + topo + 1))];
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${a.folha ? '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' : ""}<sheetViews><sheetView workbookViewId="0"><pane ySplit="${topo}" topLeftCell="A${topo + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${a.colunas.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c[1]}" customWidth="1"/>`).join("")}</cols><sheetData>${corpo.join("")}</sheetData>${a.folha ? '<pageMargins left="0.4" right="0.4" top="0.4" bottom="0.4" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="1"/>' : `<autoFilter ref="A1:${col(n - 1)}${a.linhas.length + 1}"/>`}</worksheet>`;
  }

  const TAB = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = (b) => { let c = ~0; for (const x of b) c = TAB[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
  async function zip(arquivos) {
    const partes = [], indice = []; let pos = 0;
    for (const [nome, texto] of arquivos) {
      const cru = new TextEncoder().encode(texto), n = new TextEncoder().encode(nome);
      const b = new Uint8Array(await new Response(new Blob([cru]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer());
      const meio = new DataView(new ArrayBuffer(26)), m = [20, 0, 8, 0, 0x21];
      m.forEach((v, i) => meio.setUint16(i * 2, v, true));
      meio.setUint32(10, crc(cru), true); meio.setUint32(14, b.length, true); meio.setUint32(18, cru.length, true); meio.setUint16(22, n.length, true);
      const u = new Uint8Array(meio.buffer), fim = new DataView(new ArrayBuffer(14)); fim.setUint32(10, pos, true);
      partes.push(new Uint8Array([80, 75, 3, 4]), u, n, b);
      indice.push(new Uint8Array([80, 75, 1, 2, 20, 0]), u, new Uint8Array(fim.buffer), n);
      pos += 30 + n.length + b.length;
    }
    const tam = indice.reduce((t, x) => t + x.length, 0), f = new DataView(new ArrayBuffer(22));
    f.setUint32(0, 0x06054b50, true); f.setUint16(8, arquivos.length, true); f.setUint16(10, arquivos.length, true); f.setUint32(12, tam, true); f.setUint32(16, pos, true);
    return new Blob([...partes, ...indice, f.buffer]);
  }

  function montar(abas) {
    const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', P = "http://schemas.openxmlformats.org/", R = P + "officeDocument/2006/relationships", T = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
    return zip([
      ["[Content_Types].xml", `${X}<Types xmlns="${P}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${T}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${T}styles+xml"/>${abas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${T}worksheet+xml"/>`).join("")}</Types>`],
      ["_rels/.rels", `${X}<Relationships xmlns="${P}package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ["xl/workbook.xml", `${X}<workbook xmlns="${P}spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${abas.map((a, i) => `<sheet name="${esc(a.nome)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
      ["xl/_rels/workbook.xml.rels", `${X}<Relationships xmlns="${P}package/2006/relationships">${abas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${abas.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
      ["xl/styles.xml", `${X}<styleSheet xmlns="${P}spreadsheetml/2006/main">${ESTILOS}</styleSheet>`],
      ...abas.map((a, i) => [`xl/worksheets/sheet${i + 1}.xml`, xmlAba(a)]),
    ]);
  }

  // Todos os dados do sistema, uma aba para cada assunto.
  function abas(S, hoje) {
    const dias = [...new Set(Object.values(S.dias).flatMap((x) => Object.keys(x).filter((d) => x[d])))].sort(), cx = (n) => n == null ? null : n / G.CAIXA, sim = (x) => x ? "Sim" : "Não";
    const tipos = G.TIPOS.map((t) => [t.nome + " (caixas)", 12, 4]), porTipo = (o) => G.TIPOS.map((t) => cx(o[t.id] || 0)), P = (n) => G.periodo(S, hoje, n);
    return [
      { nome: "Granja por dia", colunas: [["Dia", 12, 2], ["Galinheiros lançados", 12, 3], ["Aves", 10, 3], ["Comercial (caixas)", 11, 4], ["Sujos (caixas)", 10, 4], ["Produção %", 10, 4], ["Sujos %", 10, 4], ["Aves mortas", 10, 3], ["Ração kg", 11, 3], ["Ração g por ave", 11, 4], ["Ração kg por dúzia", 11, 8]],
        linhas: dias.map((d) => { const t = G.resumo(S, d, true); return [d, t.lancados, t.aves, cx(t.ovos - t.ruins), cx(t.ruins), t.postura, t.ruinsPct, t.mortas, t.racao, t.gramas, t.conversao]; }) },
      { nome: "Por galinheiro", colunas: [["Dia", 12, 2], ["Local", 8], ["Aves", 9, 3], ["Semana de vida", 10, 3], ["Comercial (caixas)", 11, 4], ["Sujos (caixas)", 10, 4], ["Total de ovos", 9, 3], ["Produção % (3 dias)", 10, 4], ["Aves mortas", 9, 3], ["Aves retiradas", 9, 3], ["Ração kg", 10, 4], ["Ração g por ave", 10, 4], ["Água L", 9, 3], ["Temp. máx.", 9, 4], ["Temp. mín.", 9, 4], ["Peso do ovo g", 10, 4], ["Observação", 40]],
        linhas: dias.flatMap((d) => G.LOCAIS.map((l) => G.calcular(S, l, d)).filter((c) => c.r).map((c) => [d, c.local, c.aves, c.semana, c.r.ovos != null ? cx(c.r.ovos - (c.r.sujos || 0)) : null, cx(c.r.sujos), c.r.ovos, G.tendencia(S, c.local, d)?.v, c.r.mortas, c.r.retiradas, c.r.racao, c.gramas, c.r.agua, c.r.tmax, c.r.tmin, c.r.pesoOvo, c.r.obs])) },
      { nome: "Comparação 30 dias", colunas: [["Local", 8], ["Dias lançados", 10, 3], ["Produção %", 10, 4], ["Caixas", 10, 4], ["Sujos %", 10, 4], ["Aves mortas", 10, 3], ["Ração kg", 11, 3], ["Venda estimada", 15, 5], ["Custo da ração", 15, 5], ["Sobra depois da ração", 15, 5]],
        linhas: P(30).map((x) => [x.local, x.dias, x.postura, cx(x.ovos), x.ruinsPct, x.mortas, x.racao, x.venda, x.custo, x.sobra]) },
      { nome: "Lotes", colunas: [["Local", 8], ["Aves no começo", 11, 3], ["Conta desde", 12, 2], ["Nascimento", 12, 2], ["Linhagem", 30], ["Encerrado em", 12, 2]], linhas: S.lotes.map((l) => [l.local, l.aves, l.inicio, l.nasc, G.CURVAS[l.linhagem]?.nome || "Outra", l.fim]) },
      { nome: "Cargas", colunas: [["Dia", 12, 2], ["Cidade", 18], ["Cliente", 24], ["Caminhão", 14], ...tipos, ["Valor", 14, 5], ["Nota fiscal", 14], ["Vence em", 12, 2], ["Pago", 8], ["Pago em", 12, 2]], linhas: S.cargas.map((c) => [c.data, c.cidade, c.cliente, c.caminhao, ...porTipo(c), c.valor, c.nf, c.vence, sim(c.pago), c.pagoEm]) },
      { nome: "Entradas de ração", colunas: [["Dia", 12, 2], ["Quantidade kg", 12, 3], ["Custo", 14, 5], ["Fábrica ou fornecedor", 28]], linhas: S.rac.map((c) => [c.data, c.kg, c.valor, c.fornecedor]) },
      { nome: "Chamados", colunas: [["Dia", 12, 2], ["Local", 12], ["O que é", 20], ["Descrição", 50], ["Urgente", 9], ["Quem cuidou", 20], ["Começou em", 12, 2], ["Resolvido em", 12, 2], ["Solução", 40]], linhas: S.oco.map((o) => [o.data, o.local || "Granja", o.tipo, o.texto, sim(o.urgencia > 1), o.resp, o.andamento, o.resolvido, o.solucao]) },
      { nome: "Tratamentos", colunas: [["Começo", 12, 2], ["Fim", 12, 2], ["Locais", 24], ["Tipo", 20], ["Produto", 28], ["Dose", 24], ["Lote do produto", 16], ["Carência (dias)", 10, 3], ["Não vender até", 12, 2], ["Responsável", 24]], linhas: S.trat.map((t) => [t.inicio, t.fim, t.locais.join(", "), t.tipo, t.produto, t.dose, t.lote, t.carencia, G.fimCarencia(t), t.responsavel]) },
      { nome: "Tarefas", colunas: [["Quando", 12, 2], ["Tarefa", 36], ["Local", 12], ["Repete a cada (dias)", 11, 3], ["Última vez", 12, 2], ["Feita em", 12, 2]], linhas: S.tar.map((t) => [t.data, t.titulo, t.local || "Granja", t.repete || null, t.ultimo, t.feito]) },
      { nome: "Visitas", colunas: [["Dia", 12, 2], ["Quem", 28], ["Placa", 12], ["De onde veio", 24], ["Motivo", 28], ["Esteve com outras aves", 13], ["Veículo desinfetado", 13]], linhas: S.vis.map((v) => [v.data, v.nome, v.placa, v.origem, v.motivo, sim(v.aves), sim(v.desinfetado)]) },
      { nome: "Documentos", colunas: [["Documento", 36], ["Quem emite", 22], ["Número", 18], ["Vence em", 12, 2], ["Onde está guardado", 36]], linhas: S.doc.map((d) => [d.nome, d.orgao, d.numero, d.vence, d.obs]) },
    ];
  }

  // Só o que a fiscalização costuma pedir.
  function fiscal(S, hoje) {
    const mortes = Object.entries(S.dias).flatMap(([l, x]) => Object.entries(x).filter(([, r]) => r?.mortas != null).map(([d, r]) => [d, l, r.mortas, r.obs])).sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : a[1] < b[1] ? -1 : 1));
    return [...abas(S, hoje).filter((a) => ["Lotes", "Tratamentos", "Visitas", "Tarefas", "Documentos"].includes(a.nome)), { nome: "Mortes por dia", colunas: [["Dia", 12, 2], ["Local", 8], ["Aves mortas", 10, 3], ["Observação", 44]], linhas: mortes }];
  }

  // Folha para imprimir e anotar à mão, na mesma ordem da tela "Todos de uma vez".
  function folha(S, hoje) {
    const com = G.LOCAIS.filter((l) => G.loteEm(S, l, hoje)), ls = com.length ? com : G.LOCAIS;
    return [{ nome: "Folha do dia", folha: "Dia ____/____/______          Quem anotou: ______________________________",
      colunas: [["Local", 8, 7], ["Comercial (caixas)", 14, 6], ["Sujos (caixas)", 14, 6], ["Aves mortas", 10, 6], ["Ração (kg)", 11, 6], ["Problema ou observação", 44, 6]], linhas: ls.map((l) => [l, l[0] === "P" ? "—" : "", l[0] === "P" ? "—" : "", "", "", ""]) }];
  }

  // Texto separado por tabulação, para colar no Excel ou no Google Planilhas.
  function colavel(a) {
    const c = (v, s) => v == null ? "" : s === 2 ? G.br(v) : typeof v === "number" ? String(Math.round(v * 100) / 100).replace(".", ",") : String(v).replace(/[\t\r\n]+/g, " ").replace(/^(?=[=+\-@])/, "'");
    return [a.colunas.map((x) => x[0]), ...a.linhas.map((l) => l.map((v, i) => c(v, a.colunas[i][2])))].map((l) => l.join("\t")).join("\r\n");
  }

  const P = { montar, abas, fiscal, folha, colavel };
  if (typeof module !== "undefined") module.exports = P; else raiz.Planilha = P;
})(globalThis);
