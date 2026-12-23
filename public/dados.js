// Guarda e busca os dados. "base" é o que está no servidor; "fila" é o que ainda não subiu.
{
  const vazio = () => ({ lotes: [], dias: {}, cargas: [], oco: [], trat: [], tar: [], rac: [], vis: [], doc: [], cfg: {} });
  // tela: "" mostra o sistema, "abrindo", "entrar" ou "comecar" (primeira conta)
  const D = globalThis.Dados = { S: vazio(), demo: false, pronto: false, erro: "", recusado: "", tela: "abrindo", eu: null, mudou: () => { }, situacao: () => { } };
  let base = vazio(), versao = 0, enviando = false, buscando = false, fila = [];
  const lerLocal = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, porLocal = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { } };

  function aplicar(E, op) {
    if (op.t === "dia") (E.dias[op.local] ??= {})[op.dia] = op.d;
    else if (op.t === "cfg") E.cfg = op.d || {};
    else E[op.t] = [...E[op.t].filter((x) => x.id !== op.id), ...(op.d ? [{ ...op.d, id: op.id }] : [])];
  }
  function ordenar(S) {
    for (const l of ["cargas", "oco", "rac", "vis"]) S[l].sort((a, b) => (a.data < b.data ? 1 : -1));
    S.trat.sort((a, b) => (a.inicio < b.inicio ? 1 : -1));
    S.doc.sort((a, b) => ((a.vence || "9") > (b.vence || "9") ? 1 : -1));
    S.tar.sort((a, b) => (a.data > b.data ? 1 : -1));
  }
  D.juntar = () => {
    if (D.demo) return;
    D.S = structuredClone(base);
    for (const op of fila) aplicar(D.S, op);
    ordenar(D.S);
  };
  D.naFila = () => fila.length;
  D.gravar = (op) => {
    if (D.demo) { aplicar(D.S, op); ordenar(D.S); return; }
    fila.push(op); porLocal("granja-fila", fila); D.juntar(); D.enviar();
  };
  D.verExemplo = (sim) => { D.demo = sim; if (sim) { D.S = Granja.exemplo(Granja.iso(new Date())); ordenar(D.S); } else D.juntar(); };

  // Conversa com o servidor. Sem resposta dele, o erro vem sem status: é falta de internet.
  async function pedir(rota, dados) {
    const r = await fetch("/api/" + rota, dados ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(dados) } : undefined);
    const x = await r.json();
    if (!r.ok) throw Object.assign(new Error(x.erro || "Não deu certo."), { status: r.status, resposta: x });
    return x;
  }
  D.pedir = pedir;
  const idDe = (op) => op.t === "dia" ? `${op.local}_${op.dia}` : op.t === "cfg" ? "geral" : op.id;
  const deDoc = (x) => { const d = x.d && x.t === "dia" ? { ...x.d, por: x.por } : x.d, [local, dia] = x.id.split("_"); return x.t === "dia" ? { t: x.t, local, dia, d } : { t: x.t, id: x.id, d }; };

  D.enviar = async () => {
    if (enviando || D.demo || D.tela || !D.eu) return;
    enviando = true;
    while (fila.length) {
      const parte = fila.slice(0, 10);
      try { await pedir("gravar", { ops: parte.map((op) => ({ t: op.t, id: idDe(op), d: op.d ?? null })) }); }
      catch (e) {
        if (e.status === 401) { sairDaqui("Sua entrada venceu. Entre de novo para enviar o que falta."); break; }
        D.recusado = e.status && e.status < 500 ? e.message : ""; break;
      }
      for (const op of parte) aplicar(base, { ...op, d: op.t === "dia" && op.d ? { ...op.d, por: D.eu.nome } : op.d });
      D.recusado = ""; fila.splice(0, parte.length); porLocal("granja-fila", fila); D.juntar();
    }
    enviando = false; D.situacao();
    if (!fila.length) D.buscar();
  };
  // Joga fora só o que o servidor recusou, a pedido da pessoa.
  D.descartar = () => { fila = []; porLocal("granja-fila", null); D.recusado = ""; D.juntar(); };

  // Busca só o que mudou desde a última vez. Uma cópia fica no aparelho para abrir sem internet.
  D.buscar = async () => {
    if (buscando || D.tela || !D.eu) return;
    buscando = true;
    try {
      let mudou = false, x;
      do { x = await pedir("dados?desde=" + versao); for (const d of x.docs) aplicar(base, deDoc(d)); mudou ||= x.v > versao; versao = x.v; } while (x.mais);
      const primeira = !D.pronto; D.pronto = true; D.erro = "";
      if (mudou || primeira) { D.juntar(); D.mudou(); if (mudou) copiar(); } else D.situacao();
    } catch (e) {
      if (e.status === 401) sairDaqui("Entre de novo.");
      else if (!D.pronto) { D.erro = "Sem internet e sem cópia neste aparelho. Tente de novo quando tiver sinal."; D.mudou(); }
    }
    buscando = false;
  };
  const COPIA = "/copia-dos-dados";
  const copiar = async () => { try { await (await caches.open("granja-dados")).put(COPIA, new Response(JSON.stringify({ usuario: D.eu.usuario, papel: D.eu.papel, versao, base }))); } catch { } };
  // A cópia pode ser de uma versão anterior, sem as listas criadas depois: elas começam vazias.
  async function abrirCopia() {
    try { const x = await (await (await caches.open("granja-dados")).match(COPIA))?.json(); if (x?.usuario === D.eu.usuario && x.papel === D.eu.papel) { versao = x.versao; base = { ...vazio(), ...x.base }; D.pronto = true; } } catch { }
  }
  function sairDaqui(motivo) { D.eu = null; porLocal("granja-eu", null); D.pronto = false; base = vazio(); versao = 0; D.tela = "entrar"; D.motivo = motivo || ""; D.juntar(); D.mudou(true); }

  // ---------- Conta ----------
  const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
  async function derivar(senha, sal) {
    const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(senha.normalize("NFC")), "PBKDF2", false, ["deriveBits"]);
    return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", iterations: 310000, salt: Uint8Array.from(sal.match(/../g), (x) => parseInt(x, 16)) }, k, 256));
  }
  D.novaSenha = async (senha) => { const sal = hex(crypto.getRandomValues(new Uint8Array(16))); return { sal, chave: await derivar(senha, sal) }; };
  D.chaveDe = async (usuario, senha) => derivar(senha, (await pedir("sal", { usuario })).sal);
  async function entrou(eu) {
    // O que ficou na fila é de quem lançou neste aparelho; outra pessoa não envia por ele.
    if (lerLocal("granja-fila-de") !== eu.usuario) { fila = []; porLocal("granja-fila", null); }
    porLocal("granja-fila-de", eu.usuario); porLocal("granja-eu", eu); D.eu = eu; D.tela = ""; D.motivo = ""; D.erro = "";
    await abrirCopia(); D.juntar(); D.mudou(true); await D.buscar(); D.enviar();
  }
  D.entrar = async (usuario, senha) => entrou(await pedir("entrar", { usuario, chave: await D.chaveDe(usuario, senha) }));
  D.comecar = async (nome, usuario, senha) => entrou(await pedir("comecar", { nome, usuario, ...(await D.novaSenha(senha)) }));
  D.sair = async () => { await pedir("sair", {}); fila = []; porLocal("granja-fila", null); try { await caches.delete("granja-dados"); } catch { } sairDaqui(); };

  D.ligar = async () => {
    fila = lerLocal("granja-fila") || [];
    try { await entrou(await pedir("eu")); }
    catch (e) {
      const antes = lerLocal("granja-eu");
      if (e.status === 401) { if (e.resposta.novo) { D.tela = "comecar"; D.mudou(); } else sairDaqui(antes ? "Entre de novo." : ""); }
      else if (antes) await entrou(antes); // sem internet: abre com a cópia do aparelho
      else { D.tela = "entrar"; D.motivo = "Sem internet. Na primeira vez é preciso ter sinal para entrar."; D.mudou(); }
    }
  };
  const acordar = () => { if (document.visibilityState === "visible") { if (fila.length) D.enviar(); else D.buscar(); } };
  addEventListener("online", acordar); document.addEventListener("visibilitychange", acordar); setInterval(acordar, 30000);
}
