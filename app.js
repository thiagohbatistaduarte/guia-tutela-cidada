/* Guia de Tutela Cidadã — app estático (sem dependências) */
(function () {
  "use strict";
  const G = window.GUIA;
  const $app = document.getElementById("app");
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem("tutela:" + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("tutela:" + k, JSON.stringify(v)); } catch (e) { } }
  };
  function toast(msg) {
    const t = document.getElementById("toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 2200);
  }

  // Seções: 0 apresentação, 1..6 etapas, 7 combinar/verificar, último = validação (vai para "Sobre")
  const SECS = G.sections.filter(s => s.title !== "Validação do guia");
  const VALID = G.sections.find(s => s.title === "Validação do guia");
  const STEP_SUB = [
    "Por que e como usar este guia",
    "Zoneamento, água, lotes e licenças",
    "Acervo, protocolos e fotos datadas",
    "Informação, denúncia, ouvidoria, conselho",
    "Ministério Público, Defensoria, órgão estadual",
    "Ação popular e ação civil pública",
    "Câmara, orçamento e Executivo",
    "Rotas que se reforçam e checagem final"
  ];
  const stepNum = i => (i >= 1 && i <= 6 ? String(i) : i === 0 ? "i" : "✓");
  const shortTitle = t => t.replace(/^Etapa \d: /, "");

  // ---------- Tarefas (derivadas do texto do guia) ----------
  const TASKS = [
    { sec: 1, title: "Conhecer o território", items: [
      "Marcar localização e limites da área (lotes, quarteirões, imagem aérea)",
      "Verificar o zoneamento da área no Plano Diretor",
      "Levantar nascentes, córregos, represas, brejos e APP na base cartográfica oficial",
      "Reunir o histórico: aprovação do loteamento, matrículas e proprietários",
      "Listar alvarás, autorizações de supressão e processos em andamento",
      "Registrar vegetação, fauna e relatos de moradores antigos",
      "Comparar os mapas oficiais com o que se vê no local",
      "Pedir certidões de matrícula e cópia da planta aprovada do loteamento"] },
    { sec: 2, title: "Documentar", items: [
      "Criar pasta compartilhada com acesso de mais de uma pessoa",
      "Numerar documentos e padronizar nomes começando pela data",
      "Montar a planilha de controle do acervo (Quadro 1)",
      "Fotografar com data e localização ativadas, sempre dos mesmos pontos",
      "Guardar e-mails completos e salvar em PDF as páginas dos sistemas da Prefeitura",
      "Registrar reuniões e audiências: data, local, participantes e o que foi prometido"] },
    { sec: 3, title: "Provocar a Administração", items: [
      "Enviar pedido de acesso à informação com perguntas fechadas e numeradas (Modelo 1)",
      "Anotar o prazo de resposta (20 dias, prorrogáveis por mais 10)",
      "Recorrer em até 10 dias se a resposta for negada ou incompleta (Modelo 2)",
      "Denunciar por escrito ao órgão ambiental e à fiscalização, com fotos e localização",
      "Em risco imediato, acionar a Defesa Civil (199)",
      "Acionar a Ouvidoria quando um órgão não responder ou fugir da pergunta",
      "Contestar demarcação de APP errada (recurso de discordância ou pedido de revisão)",
      "Acompanhar a pauta do conselho municipal de meio ambiente e enviar manifestação (Modelo 4)",
      "Pedir aos conselheiros vista do processo e vistoria conjunta"] },
    { sec: 4, title: "Acionar os órgãos de controle", items: [
      "Enviar representação ao Ministério Público ou à Defensoria (Modelo 3)",
      "Pedir providências específicas: vistoria, perícia independente, recomendação",
      "Se houver arquivamento, ler o motivo e recorrer no prazo",
      "Renovar a representação quando surgirem fatos novos",
      "Se houver represa, perguntar ao órgão estadual de recursos hídricos sobre cadastro e outorga",
      "Comunicar ao conselho profissional laudo ou estudo sem ART"] },
    { sec: 5, title: "Judicializar", items: [
      "Organizar a prova: documentos da própria Administração e prova técnica",
      "Buscar apoio jurídico gratuito (Defensoria, núcleos de prática jurídica, advocacia voluntária)",
      "Avaliar com advogado a ação popular",
      "Formalizar o coletivo como associação, com a proteção do meio ambiente no estatuto"] },
    { sec: 6, title: "Incidir politicamente", items: [
      "Apresentar o acervo a vereadores de diferentes partidos",
      "Pedir audiência pública na comissão de meio ambiente",
      "Pedir aos vereadores requerimentos de informação aos órgãos municipais",
      "Acompanhar projetos de lei sobre a área",
      "Participar das audiências do PPA, da LDO e do orçamento, com sugestões por escrito",
      "Pedir por ofício ao Prefeito os instrumentos do Quadro 2 (decreto de APP, preempção, TDC etc.)"] },
    { sec: 7, title: "Verificar antes de enviar", items: [
      "Cada fato tem data e documento indicado, com número e página",
      "Normas lidas na versão atualizada, no site oficial",
      "Decisões judiciais conferidas no site do tribunal",
      "O texto separa o que está documentado do que é interpretação",
      "Termos técnicos usados no sentido legal",
      "Documento revisado por outra pessoa",
      "Laudos assinados por profissional habilitado, com ART"] }
  ];
  const taskKey = (g, i) => g + "." + i;
  function taskStats(gi) {
    const done = store.get("tasks", {});
    const list = gi === undefined ? TASKS.flatMap((g, a) => g.items.map((_, b) => taskKey(a, b))) : TASKS[gi].items.map((_, b) => taskKey(gi, b));
    const n = list.filter(k => done[k]).length;
    return { n, total: list.length };
  }

  // ---------- Renderização de blocos ----------
  function renderBlocks(blocks) {
    let h = "", ul = null;
    const flush = () => { if (ul !== null) { h += `<ul class="b">${ul}</ul>`; ul = null; } };
    let cap = "";
    for (const [t, x] of blocks) {
      if (t !== "b") flush();
      if (t === "p") h += `<p>${esc(x)}</p>`;
      else if (t === "h2") h += `<h2>${esc(x)}</h2>`;
      else if (t === "b") { ul = (ul || "") + `<li>${esc(x)}</li>`; }
      else if (t === "n") {
        const m = x.match(/^(\d+)\. ([^.]+)\. (.*)$/);
        h += `<div class="principle"><span class="num">${m[1]}</span><div><b>${esc(m[2])}.</b> ${esc(m[3])}</div></div>`;
      }
      else if (t === "box") h += `<aside class="case"><h4>No caso da Mata do Lareira</h4><p>${esc(x)}</p></aside>`;
      else if (t === "cap") cap = x;
      else if (t === "table") { h += renderTable(cap, x); cap = ""; }
    }
    flush();
    return h;
  }
  function renderTable(cap, rows) {
    const [head, ...body] = rows;
    let h = cap ? `<div class="qcap">${esc(cap)}</div>` : "";
    for (const r of body) {
      if (r.every(c => c === "..." )) continue;
      h += `<div class="qrow">` + r.map((c, i) => `<div><span>${esc(head[i])}</span>${esc(c)}</div>`).join("") + `</div>`;
    }
    return h;
  }

  // ---------- Páginas ----------
  const pages = {};

  pages.inicio = () => {
    const st = taskStats();
    let h = `<section class="hero">
      <span class="tag">Versão experimental</span>
      <h1>Como defender uma área verde do seu bairro</h1>
      <p>Rotas, prazos e modelos de documentos a partir da experiência da Mata do Lareira, em Belo Horizonte.</p>
      <div class="row"><a class="btn light" href="#/etapa/0">Comece aqui</a><a class="btn sec" href="#/fluxo">Ver o fluxograma</a></div>
    </section>
    <h2>As seis etapas</h2><div class="grid">`;
    for (let i = 1; i <= 6; i++) {
      h += `<a class="card stepcard" href="#/etapa/${i}"><span class="num">${i}</span><b>${esc(shortTitle(SECS[i].title))}</b><small>${esc(STEP_SUB[i])}</small></a>`;
    }
    h += `</div>
    <a class="card cta" href="#/registrar"><b>Registre a área que você quer proteger</b><span>Marque no mapa de satélite, junte fotos e comentários e gere um relatório inicial, já organizado, para o primeiro pedido de proteção.</span><span class="btn light">Começar registro</span></a>
    <h2>Ferramentas</h2><div class="list">
      <a class="card listitem" href="#/tarefas"><div class="grow"><b>Lista de tarefas</b><div class="muted">${st.n} de ${st.total} marcadas neste aparelho</div><div class="progress"><i style="width:${st.total ? (100 * st.n / st.total) : 0}%"></i></div></div><span class="chev">›</span></a>
      <a class="card listitem" href="#/modelos"><div class="grow"><b>Modelos de documentos</b><div class="muted">Preencha, copie e protocole</div></div><span class="chev">›</span></a>
      <a class="card listitem" href="#/etapa/7"><div class="grow"><b>Verificar antes de enviar</b><div class="muted">Checagem final de qualquer documento</div></div><span class="chev">›</span></a>
      <a class="card listitem" href="#/caso"><div class="grow"><b>O caso da Mata do Lareira</b><div class="muted">O que funcionou, o que não funcionou e por quê</div></div><span class="chev">›</span></a>
      <a class="card listitem" href="#/glossario"><div class="grow"><b>Glossário</b><div class="muted">${G.glossary.length} termos técnicos explicados</div></div><span class="chev">›</span></a>
      <a class="card listitem" href="#/sobre"><div class="grow"><b>Sobre o guia</b><div class="muted">Origem, avisos e como compartilhar</div></div><span class="chev">›</span></a>
    </div>` + installBox();
    return h;
  };

  pages.etapas = () => {
    let h = `<h1>Etapas</h1><p class="muted">As etapas 1 e 2 vêm sempre primeiro. As etapas 3, 4 e 5 seguem uma ordem de escalonamento. A etapa 6 corre em paralelo.</p><div class="list"><a class="card listitem" href="#/fluxo"><span class="num">⇣</span><div class="grow"><b>Fluxograma das rotas</b><div class="muted">Visão geral das seis etapas</div></div><span class="chev">›</span></a>`;
    SECS.forEach((s, i) => {
      h += `<a class="card listitem" href="#/etapa/${i}"><span class="num">${stepNum(i)}</span><div class="grow"><b>${esc(shortTitle(s.title))}</b><div class="muted">${esc(STEP_SUB[i] || "")}</div></div><span class="chev">›</span></a>`;
    });
    return h + `</div>`;
  };

  pages.etapa = (arg) => {
    const i = Math.max(0, Math.min(SECS.length - 1, parseInt(arg, 10) || 0));
    const s = SECS[i];
    let h = (i >= 1 && i <= 6 ? `<p class="muted" style="margin-top:16px">Etapa ${i} de 6</p><h1 style="margin-top:0">${esc(shortTitle(s.title))}</h1>` : `<h1>${esc(s.title)}</h1>`);
    h += renderBlocks(s.blocks);
    const ti = TASKS.findIndex(g => g.sec === i);
    if (ti >= 0) {
      const st = taskStats(ti);
      h += `<a class="card listitem" href="#/tarefas/${ti}" style="margin-top:20px"><div class="grow"><b>Tarefas desta etapa</b><div class="muted">${st.n} de ${st.total} marcadas</div></div><span class="chev">›</span></a>`;
    }
    h += `<div class="pager">` +
      (i > 0 ? `<a class="btn sec" href="#/etapa/${i - 1}">‹ ${esc(shortTitle(SECS[i - 1].title))}</a>` : `<span></span>`) +
      (i < SECS.length - 1 ? `<a class="btn next" href="#/etapa/${i + 1}">${esc(shortTitle(SECS[i + 1].title))} ›</a>` : `<a class="btn next" href="#/modelos">Modelos ›</a>`) +
      `</div><p class="note">Normas vigentes em dezembro de 2026. Confira a redação atual na fonte oficial antes de usar. Este guia não substitui orientação jurídica ou técnica.</p>`;
    return h;
  };

  pages.fluxo = () => {
    const node = (i, body, cls = "") => `<a class="fnode ${cls}" href="#/etapa/${i}"><h3><span class="num">${i}</span>${esc(shortTitle(SECS[i].title))}</h3><p>${body}</p></a>`;
    return `<h1>Fluxograma das rotas</h1><p class="muted">Toque em uma etapa para abrir o passo a passo.</p>
    <div class="flow">
      <a class="band" href="#/etapa/2" style="display:block;text-decoration:none;color:inherit"><b>Etapa 2 · Documentar</b> acompanha todas as outras, do início ao fim: acervo cronológico, protocolos, fotos datadas, respostas.</a>
      ${node(1, "Zoneamento e lotes · nascentes, cursos d'água e APP na base oficial · histórico do parcelamento · licenças e alvarás já concedidos")}
      <div class="arrow"></div>
      ${node(3, "Pedido de acesso à informação · denúncia ao órgão ambiental e à fiscalização · Ouvidoria · recurso de discordância de APP · manifestação no conselho municipal. Recorra sempre que a resposta for evasiva, incompleta ou sem fundamentação.")}
      <div class="arrow"></div>
      <div class="decision"><div class="diamond">A resposta resolveu ou há prazo para resolver?</div><div class="yes"><b>Sim:</b> acompanhar prazos, vistorias e cumprimento</div></div>
      <div class="arrow">não, ou há risco de dano</div>
      ${node(4, "Representação ao Ministério Público e à Defensoria (peça providência específica) · órgão estadual de recursos hídricos e barragens · Defesa Civil · conselho profissional. Se houver arquivamento, recorra e apresente novos documentos.")}
      <div class="arrow">obra iminente, ato ilegal ou omissão persistente</div>
      ${node(5, "Ação popular (qualquer cidadão eleitor, com advogado) · apoio a ação civil pública do MP, da Defensoria ou de associação · prioridade para a prova técnica e os documentos da própria Administração")}
      <div class="arrow">em paralelo às etapas 3 a 5</div>
      ${node(6, "Câmara Municipal: audiências, requerimentos, projetos de lei · orçamento: LDO e PPA · Executivo: decreto de APP, preempção, TDC, unidade de conservação, desapropriação", "par")}
      <a class="band" href="#/etapa/7" style="display:block;text-decoration:none;color:inherit"><b>Verificar</b> antes de enviar qualquer documento: fonte exata, data, norma conferida, fato separado de interpretação.</a>
    </div>
    <details class="grp" style="margin-top:18px"><summary>Ver o fluxograma em imagem</summary><img class="full" src="fluxograma.png" alt="Fluxograma das seis etapas do Guia de Tutela Cidadã" loading="lazy"><p><a href="fluxograma.png" download>Baixar imagem</a></p></details>`;
  };

  pages.tarefas = (arg) => {
    const done = store.get("tasks", {});
    const open = arg !== undefined ? parseInt(arg, 10) : -1;
    const st = taskStats();
    let h = `<h1>Lista de tarefas</h1><p class="muted">Marque o que o grupo já fez. As marcações ficam salvas só neste aparelho.</p>
      <div class="progress" style="height:8px"><i style="width:${st.total ? 100 * st.n / st.total : 0}%"></i></div><p class="muted">${st.n} de ${st.total} tarefas</p>`;
    TASKS.forEach((g, gi) => {
      const s = taskStats(gi);
      h += `<details class="grp" ${gi === open ? "open" : ""} id="g${gi}"><summary><span class="num">${stepNum(g.sec)}</span>${esc(g.title)}<span class="cnt">${s.n}/${s.total}</span></summary>`;
      g.items.forEach((it, ii) => {
        const k = taskKey(gi, ii);
        h += `<label class="check ${done[k] ? "done" : ""}"><input type="checkbox" data-k="${k}" ${done[k] ? "checked" : ""}><span>${esc(it)}</span></label>`;
      });
      h += `<p><a href="#/etapa/${g.sec}">Abrir a etapa ›</a></p></details>`;
    });
    h += `<div class="row"><button class="btn sec" id="t-share">Copiar resumo</button><button class="btn sec" id="t-reset">Limpar marcações</button></div>`;
    return h;
  };
  pages.tarefas.after = (arg) => {
    $app.querySelectorAll("input[data-k]").forEach(cb => cb.addEventListener("change", () => {
      const d = store.get("tasks", {}); if (cb.checked) d[cb.dataset.k] = Date.now(); else delete d[cb.dataset.k];
      store.set("tasks", d); cb.closest(".check").classList.toggle("done", cb.checked);
      const gi = +cb.dataset.k.split(".")[0], s = taskStats(gi), all = taskStats();
      document.querySelector(`#g${gi} .cnt`).textContent = `${s.n}/${s.total}`;
      $app.querySelector(".progress i").style.width = (100 * all.n / all.total) + "%";
      $app.querySelector(".progress + p").textContent = `${all.n} de ${all.total} tarefas`;
    }));
    document.getElementById("t-reset").addEventListener("click", () => {
      if (!taskStats().n) return;
      store.set("tasks_backup", store.get("tasks", {})); store.set("tasks", {}); render();
      toast("Marcações limpas");
    });
    document.getElementById("t-share").addEventListener("click", () => {
      const d = store.get("tasks", {});
      const txt = "Guia de Tutela Cidadã: andamento\n\n" + TASKS.map((g, gi) => g.title.toUpperCase() + "\n" + g.items.map((it, ii) => (d[taskKey(gi, ii)] ? "[x] " : "[ ] ") + it).join("\n")).join("\n\n");
      copy(txt);
    });
    if (arg !== undefined) { const el = document.getElementById("g" + arg); if (el) el.scrollIntoView({ block: "start" }); }
  };

  // ---------- Modelos ----------
  const COMMON = [
    { k: "nome", label: "Seu nome (ou da associação)", re: [/\[Nome\]/g, /\[Nome ou associação\]/g] },
    { k: "doc", label: "Documento de identificação", re: [/\[documento de identificação\]/g] },
    { k: "contato", label: "E-mail para resposta / contato", re: [/\[endereço eletrônico para resposta\]/g] },
    { k: "qualif", label: "Qualificação e contato (para representações)", re: [/\[qualificação e contato\]/g] },
    { k: "municipio", label: "Município", re: [/\[município\]/g] },
    { k: "estado", label: "Estado", re: [/\[estado\]/g] },
    { k: "local", label: "Local e data", re: [/\[Local e data\]/g] }
  ];
  pages.modelos = () => {
    let h = `<h1>Modelos de documentos</h1>${renderBlocks(G.modelsIntro)}<div class="list">`;
    G.models.forEach((m, i) => {
      const saved = store.get("model" + i, null);
      h += `<a class="card listitem" href="#/modelo/${i}"><span class="num">${i + 1}</span><div class="grow"><b>${esc(m.title)}</b>${saved ? `<div class="muted">Rascunho salvo neste aparelho</div>` : ""}</div><span class="chev">›</span></a>`;
    });
    return h + `</div><p class="note">Guarde sempre o comprovante de protocolo e registre o documento na planilha do acervo (Etapa 2).</p>`;
  };
  const baseText = i => G.models[i].lines.join("\n\n");
  function fillCommon(txt) {
    const c = store.get("common", {});
    for (const f of COMMON) if (c[f.k] && c[f.k].trim()) for (const r of f.re) txt = txt.replace(r, c[f.k].trim());
    return txt;
  }
  pages.modelo = (arg) => {
    const i = Math.max(0, Math.min(G.models.length - 1, parseInt(arg, 10) || 0));
    const m = G.models[i], c = store.get("common", {});
    const base = baseText(i);
    const used = COMMON.filter(f => f.re.some(r => r.test(base)));
    COMMON.forEach(f => f.re.forEach(r => r.lastIndex = 0));
    const txt = store.get("model" + i, null) ?? fillCommon(base);
    let h = `<p class="muted" style="margin-top:16px">${esc(m.n)}</p><h1 style="margin-top:0">${esc(m.title)}</h1>
      <details class="grp" open><summary>Dados comuns<span class="cnt">preenchem todos os modelos</span></summary><div class="fields">`;
    used.forEach(f => { h += `<div><label class="f" for="c-${f.k}">${esc(f.label)}</label><input class="t" id="c-${f.k}" data-k="${f.k}" value="${esc(c[f.k] || "")}" autocomplete="off"></div>`; });
    h += `</div><p class="muted">Os dados ficam só neste aparelho. Ao alterar, o texto abaixo é atualizado, preservando o que você já editou.</p></details>
      <label class="f" for="mtxt">Texto do documento (edite à vontade; complete os trechos entre colchetes)</label>
      <div id="pend"></div>
      <textarea class="t" id="mtxt" spellcheck="true">${esc(txt)}</textarea>
      <div class="sticky-actions"><button class="btn" id="m-copy">Copiar texto</button>${navigator.share ? `<button class="btn sec" id="m-share">Compartilhar</button>` : ""}<button class="btn sec" id="m-dl">Baixar .txt</button></div>
      <div class="row"><button class="btn sec" id="m-reset">Restaurar modelo original</button></div>
      <p class="note">Adapte o modelo à sua situação e confira as normas citadas. Sempre que possível, protocole pelo canal oficial do órgão e guarde o comprovante.</p>
      <div class="pager">${i > 0 ? `<a class="btn sec" href="#/modelo/${i - 1}">‹ Modelo ${i}</a>` : "<span></span>"}${i < G.models.length - 1 ? `<a class="btn next" href="#/modelo/${i + 1}">Modelo ${i + 2} ›</a>` : "<span></span>"}</div>`;
    return h;
  };
  pages.modelo.after = (arg) => {
    const i = Math.max(0, Math.min(G.models.length - 1, parseInt(arg, 10) || 0));
    const ta = document.getElementById("mtxt"), pend = document.getElementById("pend");
    const upd = () => {
      const n = (ta.value.match(/\[[^\]]+\]/g) || []).length;
      pend.innerHTML = n ? `<div class="pending">Faltam <b>${n}</b> trecho${n > 1 ? "s" : ""} entre colchetes para completar.</div>` : `<div class="pending" style="background:var(--mid)">Nenhum trecho pendente. Revise e protocole.</div>`;
    };
    upd();
    let tmr; ta.addEventListener("input", () => { upd(); clearTimeout(tmr); tmr = setTimeout(() => store.set("model" + i, ta.value), 300); });
    $app.querySelectorAll("input[data-k]").forEach(inp => {
      let prev = inp.value.trim();
      inp.addEventListener("change", () => {
        const c = store.get("common", {}); c[inp.dataset.k] = inp.value; store.set("common", c);
        const f = COMMON.find(x => x.k === inp.dataset.k), val = inp.value.trim();
        let t = ta.value;
        if (prev) t = t.split(prev).join(val || f.re[0].source.replace(/\\/g, ""));
        else if (val) for (const r of f.re) t = t.replace(r, val);
        ta.value = t; prev = val; store.set("model" + i, t); upd();
      });
    });
    document.getElementById("m-copy").addEventListener("click", () => copy(ta.value));
    const sh = document.getElementById("m-share");
    if (sh) sh.addEventListener("click", () => navigator.share({ title: G.models[i].title, text: ta.value }).catch(() => { }));
    document.getElementById("m-dl").addEventListener("click", () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([ta.value], { type: "text/plain;charset=utf-8" }));
      a.download = G.models[i].n.replace(/\s+/g, "-").toLowerCase() + ".txt"; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
    document.getElementById("m-reset").addEventListener("click", () => {
      store.set("model" + i + "_backup", ta.value);
      localStorage.removeItem("tutela:model" + i); ta.value = fillCommon(baseText(i)); upd(); toast("Modelo restaurado");
    });
  };

  pages.glossario = () => {
    let h = `<h1>Glossário</h1><div class="search"><input class="t" id="q" type="search" placeholder="Buscar termo..." aria-label="Buscar termo"></div><dl class="gl" id="gl">`;
    for (const g of G.glossary) h += `<div data-s="${esc((g.t + " " + g.d).toLowerCase())}"><dt>${esc(g.t)}</dt><dd>${esc(g.d)}</dd></div>`;
    return h + `</dl><p class="muted" id="none" hidden>Nenhum termo encontrado.</p>`;
  };
  pages.glossario.after = () => {
    const q = document.getElementById("q");
    q.addEventListener("input", () => {
      const v = q.value.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      let n = 0;
      document.querySelectorAll("#gl > div").forEach(d => {
        const ok = !v || d.dataset.s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(v);
        d.hidden = !ok; if (ok) n++;
      });
      document.getElementById("none").hidden = n > 0;
    });
  };

  pages.caso = () => {
    let h = `<h1>O caso da Mata do Lareira</h1><p>A Mata do Lareira fica na Regional Venda Nova de Belo Horizonte e tem nascentes, um córrego e uma represa. Entre 2023 e 2026, a comunidade do entorno percorreu, por tentativa e erro, os caminhos que este guia organiza. Os quadros abaixo mostram, etapa por etapa, o que funcionou, o que não funcionou e por quê.</p>`;
    SECS.forEach((s, i) => {
      const boxes = s.blocks.filter(b => b[0] === "box");
      if (!boxes.length) return;
      h += `<h2><a href="#/etapa/${i}" style="text-decoration:none">${esc(s.title)} ›</a></h2>`;
      boxes.forEach(b => h += `<aside class="case"><p>${esc(b[1])}</p></aside>`);
    });
    return h;
  };

  pages.sobre = () => `<h1>Sobre o guia</h1>
    <p>Este app adapta, para leitura no celular, o <b>Guia de Tutela Cidadã de Áreas Verdes Urbanas</b>, elaborado como apêndice de uma tese de doutorado em Direito sobre a defesa da Mata do Lareira, em Belo Horizonte.</p>
    <p>O guia foi escrito para moradores, coletivos e associações, mas também para vereadores, assessores, conselheiros municipais, estudantes e núcleos de prática jurídica que apoiam essas mobilizações.</p>
    <h2>Avisos</h2>
    <ul class="b"><li>O guia não substitui a orientação de advogados, defensores públicos, engenheiros ou biólogos.</li>
    <li>As normas citadas eram as vigentes em dezembro de 2026. Confira se houve alteração antes de utilizá-las.</li>
    <li>Suas marcações e rascunhos ficam salvos apenas neste aparelho, no navegador. Nada é enviado para servidores.</li></ul>
    <h2>Validação</h2>${VALID ? renderBlocks(VALID.blocks) : ""}
    <h2>Compartilhar</h2><p>Envie o endereço deste app para outras pessoas ou instale-o na tela inicial do celular.</p>
    <div class="row"><button class="btn" id="s-share">Compartilhar o app</button></div>
    <div class="card" style="text-align:center"><img src="qrcode.png" alt="QR Code com o endereço do app" style="width:min(260px,80%);height:auto"><p class="muted">Aponte a câmera do celular para abrir o guia. Use em aulas, cartazes e reuniões.</p><a class="btn sec" href="qrcode.png" download="qrcode-guia-tutela-cidada.png">Baixar QR Code</a></div>
    ${installBox()}
    <p class="note">Versão experimental · dezembro de 2026</p>`;
  pages.sobre.after = () => {
    document.getElementById("s-share").addEventListener("click", shareApp);
  };

  // ---------- Instalação / compartilhamento ----------
  let deferred = null;
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; });
  const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  function installBox() {
    if (isStandalone()) return "";
    return `<div class="install"><b>Instale na tela inicial</b>
      <p class="muted" style="margin:.3em 0 .6em">O guia vira um ícone no celular e funciona mesmo sem internet depois de aberto uma vez.</p>
      <button class="btn" id="inst-btn">Instalar o app</button><div id="inst-help"></div></div>`;
  }
  function installHelp() {
    const ua = navigator.userAgent;
    const ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const inapp = /FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)/i.test(ua);
    const samsung = /SamsungBrowser/i.test(ua);
    if (inapp) return "Você abriu o link dentro de outro aplicativo (como WhatsApp ou Instagram), que não permite instalar. Toque nos três pontinhos ou no ícone de compartilhar e escolha <b>Abrir no navegador</b> (Chrome ou Safari). Depois toque de novo em Instalar.";
    if (ios) return "No iPhone, a instalação é feita pelo navegador: toque no botão <b>Compartilhar</b> (o quadrado com a seta para cima), role as opções e escolha <b>Adicionar à Tela de Início</b>. Depois toque em <b>Adicionar</b>.";
    if (samsung) return "No Samsung Internet, toque no menu <b>☰</b>, depois em <b>Adicionar página a</b> e escolha <b>Tela inicial</b>.";
    return "Toque no menu do navegador (<b>⋮</b>, no canto superior direito do Chrome) e escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>. Se a opção não aparecer, recarregue a página e espere alguns segundos.";
  }
  document.addEventListener("click", e => {
    if (!e.target || e.target.id !== "inst-btn") return;
    if (deferred) { deferred.prompt(); deferred.userChoice.finally(() => { deferred = null; }); return; }
    const h = document.getElementById("inst-help");
    if (h) h.innerHTML = `<p class="pending" style="margin-top:10px">${installHelp()}</p>`;
  });
  window.addEventListener("appinstalled", () => { toast("App instalado"); document.querySelectorAll(".install").forEach(x => x.remove()); });
  function shareApp() {
    const url = location.href.split("#")[0];
    if (navigator.share) navigator.share({ title: "Guia de Tutela Cidadã de Áreas Verdes", text: "Como defender uma área verde do seu bairro: rotas, prazos e modelos.", url }).catch(() => { });
    else copy(url, "Endereço copiado");
  }
  function copy(text, msg) {
    const ok = () => toast(msg || "Texto copiado");
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(ok, () => fallback());
    else fallback();
    function fallback() {
      const t = document.createElement("textarea"); t.value = text; t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select(); try { document.execCommand("copy"); ok(); } catch (e) { toast("Não foi possível copiar"); } t.remove();
    }
  }

  // ---------- Fonte ----------
  const SIZES = [17, 19, 21];
  function applyFont() { document.documentElement.style.setProperty("--fs", SIZES[store.get("fs", 0)] + "px"); }
  document.getElementById("btn-font").addEventListener("click", () => { store.set("fs", (store.get("fs", 0) + 1) % SIZES.length); applyFont(); });
  applyFont();

  // ---------- Roteador ----------
  const TAB = { inicio: "inicio", etapas: "etapas", etapa: "etapas", fluxo: "etapas", registrar: "registrar", area: "registrar", relatorio: "registrar", tarefas: "tarefas", modelos: "modelos", modelo: "modelos" };
  function render() {
    const parts = location.hash.replace(/^#\/?/, "").split("/");
    const name = pages[parts[0]] ? parts[0] : "inicio";
    const arg = parts[1];
    $app.innerHTML = pages[name](arg);
    if (pages[name].after) pages[name].after(arg);
    document.querySelectorAll(".tabs a").forEach(a => a.classList.toggle("on", a.dataset.tab === TAB[name]));
    const h1 = $app.querySelector("h1");
    document.title = (name === "inicio" ? "" : (h1 ? h1.textContent + " · " : "")) + "Guia de Tutela Cidadã";
  }
  let lastHash = null;
  window.addEventListener("hashchange", () => {
    render();
    if (!(location.hash.startsWith("#/tarefas/"))) window.scrollTo(0, 0);
    $app.focus({ preventScroll: true });
    lastHash = location.hash;
  });
  window.TUTELA = { pages, esc, store, toast, copy, render };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", render); else setTimeout(render, 0);

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => { }));
  }
})();
