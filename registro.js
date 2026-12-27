/* Registro da área, fotos e relatório preliminar (v2) */
(function () {
  "use strict";
  const T = window.TUTELA, X = window.TEXTOS;
  const { esc, store, toast, copy } = T;
  const $app = document.getElementById("app");

  // ---------- IndexedDB ----------
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open("tutela", 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        d.createObjectStore("areas", { keyPath: "id" });
        const f = d.createObjectStore("fotos", { keyPath: "id" });
        f.createIndex("area", "area");
      };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  async function tx(store, mode, fn) {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode), s = t.objectStore(store);
      const out = fn(s); t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => rej(t.error);
    });
  }
  const getArea = id => tx("areas", "readonly", s => s.get(id));
  const putArea = a => { a.atualizado = Date.now(); return tx("areas", "readwrite", s => s.put(a)); };
  const allAreas = () => tx("areas", "readonly", s => s.getAll());
  const fotosDe = id => tx("fotos", "readonly", s => s.index("area").getAll(id)).then(l => l.sort((a, b) => a.ordem - b.ordem));
  const putFoto = f => tx("fotos", "readwrite", s => s.put(f));
  const delFoto = id => tx("fotos", "readwrite", s => s.delete(id));
  async function delArea(id) {
    const fs = await fotosDe(id);
    await tx("fotos", "readwrite", s => fs.forEach(f => s.delete(f.id)));
    await tx("areas", "readwrite", s => s.delete(id));
  }
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  function novaArea() {
    const carac = {}, ameaca = {}, pedidos = {};
    X.caracteristicas.forEach(c => carac[c.k] = false);
    X.ameacas.forEach(c => ameaca[c.k] = false);
    X.pedidos.forEach(p => pedidos[p.k] = p.on);
    return { id: uid(), criado: Date.now(), nome: "", endereco: "", municipio: "", uf: "", lat: null, lng: null, zoom: 17,
      zoneamento: "", relato: "", historico: "", destinatario: "", carac, ameaca, pedidos, casos: true, mapa: null };
  }

  const fmtData = (ms, hora) => { if (!ms) return ""; const d = new Date(ms); return d.toLocaleDateString("pt-BR") + (hora ? " " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : ""); };
  const fmtCoord = (lat, lng) => lat == null ? "" : `${lat.toFixed(6).replace(".", ",")}; ${lng.toFixed(6).replace(".", ",")}`;

  // ---------- Leaflet (carregado só quando necessário) ----------
  let leafletP = null;
  function loadLeaflet() {
    if (window.L) return Promise.resolve(window.L);
    if (leafletP) return leafletP;
    leafletP = new Promise((res, rej) => {
      const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "vendor/leaflet/leaflet.css"; document.head.appendChild(css);
      const s = document.createElement("script"); s.src = "vendor/leaflet/leaflet.js"; s.onload = () => res(window.L); s.onerror = rej; document.head.appendChild(s);
    });
    return leafletP;
  }
  const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
  const ESRI_LABELS = "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}";
  const OSM = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
  const ESRI_ATTR = "Imagem: Esri, Maxar, Earthstar Geographics";

  // ---------- Geocodificação (OpenStreetMap / Nominatim) ----------
  async function geocode(q) {
    const u = "https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&countrycodes=br&accept-language=pt-BR&q=" + encodeURIComponent(q);
    const r = await fetch(u, { headers: { "Accept": "application/json" } });
    if (!r.ok) throw new Error("geocode " + r.status);
    return r.json();
  }
  async function reverse(lat, lng) {
    const u = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&accept-language=pt-BR&lat=${lat}&lon=${lng}`;
    const r = await fetch(u); if (!r.ok) throw new Error("reverse"); return r.json();
  }
  function cidadeUF(ad) {
    if (!ad) return {};
    const m = ad.city || ad.town || ad.village || ad.municipality || "";
    const iso = ad["ISO3166-2-lvl4"] || ""; const uf = iso.startsWith("BR-") ? iso.slice(3) : (ad.state || "");
    return { municipio: m, uf };
  }

  // ---------- Mapa estático para o relatório ----------
  function tileImg(url) {
    return new Promise((res, rej) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => res(i); i.onerror = rej; i.src = url; });
  }
  async function mapaEstatico(lat, lng, z) {
    const W = 800, H = 500, n = 2 ** z;
    const px = (lng + 180) / 360 * n * 256;
    const rad = lat * Math.PI / 180;
    const py = (1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2 * n * 256;
    const x0 = px - W / 2, y0 = py - H / 2;
    const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
    g.fillStyle = "#ddd"; g.fillRect(0, 0, W, H);
    const jobs = [];
    for (let tx = Math.floor(x0 / 256); tx <= Math.floor((x0 + W) / 256); tx++)
      for (let ty = Math.floor(y0 / 256); ty <= Math.floor((y0 + H) / 256); ty++) {
        const url = ESRI.replace("{z}", z).replace("{x}", ((tx % n) + n) % n).replace("{y}", ty);
        jobs.push(tileImg(url).then(im => g.drawImage(im, tx * 256 - x0, ty * 256 - y0)));
      }
    await Promise.all(jobs);
    // marcador
    const cx = W / 2, cy = H / 2;
    g.beginPath(); g.arc(cx, cy, 30, 0, 2 * Math.PI); g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 3; g.stroke();
    g.beginPath(); g.arc(cx, cy, 9, 0, 2 * Math.PI); g.fillStyle = "#e53935"; g.fill(); g.lineWidth = 3; g.strokeStyle = "#fff"; g.stroke();
    g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, H - 22, W, 22); g.fillStyle = "#fff"; g.font = "13px sans-serif";
    g.fillText(ESRI_ATTR, 8, H - 7);
    return c.toDataURL("image/jpeg", 0.85); // lança erro se as imagens não permitirem uso (CORS)
  }

  // ---------- Fotos: EXIF mínimo (data e GPS) ----------
  function exif(buf) {
    try {
      const v = new DataView(buf); if (v.getUint16(0) !== 0xFFD8) return {};
      let o = 2;
      while (o < v.byteLength - 4) {
        const m = v.getUint16(o), len = v.getUint16(o + 2);
        if (m === 0xFFE1 && v.getUint32(o + 4) === 0x45786966) return parseTiff(v, o + 10);
        if ((m & 0xFF00) !== 0xFF00) break; o += 2 + len;
      }
    } catch (e) { }
    return {};
  }
  function parseTiff(v, t) {
    const le = v.getUint16(t) === 0x4949;
    const u16 = p => v.getUint16(p, le), u32 = p => v.getUint32(p, le);
    const ifd = (p) => { const n = u16(t + p), out = {}; for (let i = 0; i < n; i++) { const e = t + p + 2 + i * 12; out[u16(e)] = { type: u16(e + 2), count: u32(e + 4), off: e + 8 }; } return out; };
    const str = en => { const p = en.count > 4 ? t + u32(en.off) : en.off; let s = ""; for (let i = 0; i < en.count - 1; i++) s += String.fromCharCode(v.getUint8(p + i)); return s; };
    const rat = (en) => { const p = t + u32(en.off), r = []; for (let i = 0; i < en.count; i++) r.push(u32(p + i * 8) / u32(p + i * 8 + 4)); return r; };
    const out = {}; const i0 = ifd(u32(t + 4));
    if (i0[0x8769]) { const ex = ifd(u32(i0[0x8769].off)); const d = ex[0x9003] || ex[0x9004]; if (d) { const m = str(d).match(/(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d)/); if (m) out.data = new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]).getTime(); } }
    if (i0[0x8825]) {
      const gp = ifd(u32(i0[0x8825].off));
      if (gp[2] && gp[4]) {
        const dms = a => a[0] + a[1] / 60 + a[2] / 3600;
        let lat = dms(rat(gp[2])), lng = dms(rat(gp[4]));
        if (gp[1] && String.fromCharCode(v.getUint8(gp[1].off)) === "S") lat = -lat;
        if (gp[3] && String.fromCharCode(v.getUint8(gp[3].off)) === "W") lng = -lng;
        if (isFinite(lat) && isFinite(lng) && (lat || lng)) { out.lat = lat; out.lng = lng; }
      }
    }
    return out;
  }
  async function processarFoto(file) {
    const buf = await file.arrayBuffer();
    const meta = exif(buf);
    let bmp;
    try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); }
    catch (e) { bmp = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); }); }
    const max = 1600, sc = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.82));
    return { blob, data: meta.data || file.lastModified || Date.now(), dataFonte: meta.data ? "metadados da foto" : "data do arquivo", lat: meta.lat ?? null, lng: meta.lng ?? null };
  }
  const blobToDataURL = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });

  // ---------- Página: lista de registros ----------
  T.pages.registrar = () => `<h1>Registrar uma área</h1>
    <p>Marque no mapa a área verde que você quer proteger, junte fotos e observações e gere um <b>relatório preliminar</b>, já organizado e com os fundamentos jurídicos, para servir de base ao primeiro pedido de proteção.</p>
    <div class="row"><button class="btn" id="r-novo">+ Novo registro</button></div>
    <div class="list" id="r-lista"><p class="muted">Carregando…</p></div>
    <p class="note">Os registros e as fotos ficam guardados só neste aparelho e não são enviados a nenhum servidor. A busca de endereço consulta o OpenStreetMap, e o mapa de satélite é carregado da Esri. Faça uma cópia do relatório (PDF ou arquivo) para não perder o trabalho se limpar os dados do navegador.</p>`;
  T.pages.registrar.after = async () => {
    document.getElementById("r-novo").addEventListener("click", async () => {
      const a = novaArea(); await putArea(a); location.hash = "#/area/" + a.id;
    });
    const el = document.getElementById("r-lista");
    let l = [];
    try { l = (await allAreas()).sort((a, b) => b.atualizado - a.atualizado); } catch (e) { el.innerHTML = `<p class="pending">Este navegador não permite guardar registros (modo anônimo?).</p>`; return; }
    if (!l.length) { el.innerHTML = `<div class="card"><b>Nenhum registro ainda.</b><p class="muted" style="margin:.3em 0 0">Toque em “Novo registro” para começar.</p></div>`; return; }
    const counts = await Promise.all(l.map(a => fotosDe(a.id).then(f => f.length)));
    el.innerHTML = l.map((a, i) => `<a class="card listitem" href="#/area/${esc(a.id)}"><div class="grow"><b>${esc(a.nome || a.endereco || "Área sem nome")}</b><div class="muted">${counts[i]} foto${counts[i] === 1 ? "" : "s"} · atualizado em ${fmtData(a.atualizado)}</div></div><span class="chev">›</span></a>`).join("");
  };

  // ---------- Página: editar registro ----------
  const chip = (grp, it, on) => `<label class="chip"><input type="checkbox" data-grp="${grp}" data-k="${it.k}" ${on ? "checked" : ""}><span>${esc(it.label)}</span></label>`;
  T.pages.area = (id) => `<div id="area-root" data-id="${esc(id)}"><p class="muted">Carregando…</p></div>`;
  T.pages.area.after = async (id) => {
    const a = await getArea(id).catch(() => null);
    const root = document.getElementById("area-root");
    if (!a) { root.innerHTML = `<p>Registro não encontrado neste aparelho.</p><a class="btn" href="#/registrar">Voltar</a>`; return; }
    const c = store.get("common", {});
    root.innerHTML = `
      <p class="muted" style="margin-top:16px"><a href="#/registrar">‹ Meus registros</a></p>
      <h1 style="margin-top:0">Registro da área</h1>
      <section class="sec"><h2>1. Onde fica</h2>
        <label class="f" for="a-nome">Nome da área (como o bairro a conhece)</label>
        <input class="t" id="a-nome" data-f="nome" value="${esc(a.nome)}" placeholder="Ex.: Mata da Rua das Flores">
        <label class="f" for="a-end">Endereço ou ponto de referência</label>
        <div class="inline"><input class="t" id="a-end" data-f="endereco" value="${esc(a.endereco)}" placeholder="Rua, número, bairro, cidade" enterkeyhint="search"><button class="btn" id="a-buscar" type="button">Buscar</button></div>
        <div id="a-res" class="results"></div>
        <div class="row" style="margin:8px 0"><button class="btn sec" id="a-gps" type="button">Usar minha localização</button></div>
        <div id="a-map" class="map" aria-label="Mapa"></div>
        <p class="muted" id="a-coord">${a.lat != null ? "Ponto marcado: " + fmtCoord(a.lat, a.lng) : "Busque o endereço ou toque no mapa para marcar o ponto exato."} Arraste o marcador ou toque no mapa para ajustar.</p>
        <div class="fields">
          <div><label class="f" for="a-mun">Município</label><input class="t" id="a-mun" data-f="municipio" value="${esc(a.municipio)}"></div>
          <div><label class="f" for="a-uf">UF</label><input class="t" id="a-uf" data-f="uf" value="${esc(a.uf)}" maxlength="2"></div>
        </div>
        <label class="f" for="a-zon">Zoneamento ou classificação conhecida (opcional)</label>
        <input class="t" id="a-zon" data-f="zoneamento" value="${esc(a.zoneamento)}" placeholder="Ex.: Preservação Ambiental (Plano Diretor)">
      </section>
      <section class="sec"><h2>2. O que existe na área</h2><div class="chips">${X.caracteristicas.map(i => chip("carac", i, a.carac[i.k])).join("")}</div></section>
      <section class="sec"><h2>3. O que está ameaçando</h2><div class="chips">${X.ameacas.map(i => chip("ameaca", i, a.ameaca[i.k])).join("")}</div></section>
      <section class="sec"><h2>4. Fotos</h2>
        <p class="muted">Fotografe com data e localização ativadas no celular. Escreva em cada foto o que ela mostra.</p>
        <div class="row"><label class="btn" for="a-cam">Tirar foto</label><label class="btn sec" for="a-gal">Escolher da galeria</label></div>
        <input type="file" id="a-cam" accept="image/*" capture="environment" hidden>
        <input type="file" id="a-gal" accept="image/*" multiple hidden>
        <div id="a-fotos" class="fotos"></div>
      </section>
      <section class="sec"><h2>5. Relato</h2>
        <label class="f" for="a-rel">O que você observou, desde quando e o que mudou</label>
        <textarea class="t small" id="a-rel" data-f="relato" placeholder="Ex.: Desde março, máquinas entraram pelo lado da rua X e cortaram árvores perto da nascente…">${esc(a.relato)}</textarea>
        <label class="f" for="a-hist">História e uso da área pelo bairro (opcional)</label>
        <textarea class="t small" id="a-hist" data-f="historico" placeholder="Ex.: Moradores usam a trilha há mais de 30 anos; há relatos de nascente desde…">${esc(a.historico)}</textarea>
      </section>
      <section class="sec"><h2>6. Para quem e o que pedir</h2>
        <label class="f" for="a-dest">Destinatário (opcional)</label>
        <input class="t" id="a-dest" data-f="destinatario" list="dests" value="${esc(a.destinatario)}" placeholder="Ex.: Secretaria Municipal de Meio Ambiente">
        <datalist id="dests"><option value="Secretaria Municipal de Meio Ambiente"><option value="Ouvidoria do Município"><option value="Ministério Público - Promotoria de Justiça de Meio Ambiente"><option value="Defensoria Pública"><option value="Conselho Municipal de Meio Ambiente"><option value="Câmara Municipal - Comissão de Meio Ambiente"></datalist>
        <p class="f" style="margin-top:12px">Pedidos que entrarão no relatório</p>
        <div class="chips col">${X.pedidos.map(p => `<label class="chip"><input type="checkbox" data-grp="pedidos" data-k="${p.k}" ${a.pedidos[p.k] ? "checked" : ""}><span>${esc(p.x.replace(/[;.]$/, ""))}</span></label>`).join("")}</div>
        <label class="chip" style="margin-top:8px"><input type="checkbox" id="a-casos" ${a.casos ? "checked" : ""}><span>Incluir as experiências de proteção de Belo Horizonte</span></label>
      </section>
      <section class="sec"><h2>7. Quem registra</h2>
        <div class="fields">
          <div><label class="f" for="c-nome2">Seu nome (ou da associação)</label><input class="t" id="c-nome2" data-c="nome" value="${esc(c.nome || "")}"></div>
          <div><label class="f" for="c-cont2">Contato (e-mail ou telefone)</label><input class="t" id="c-cont2" data-c="contato" value="${esc(c.contato || "")}"></div>
        </div>
        <p class="muted">Esses dados ficam só neste aparelho e também preenchem os modelos de documentos.</p>
      </section>
      <div class="sticky-actions"><a class="btn" href="#/relatorio/${esc(a.id)}">Gerar relatório</a></div>
      <div class="row"><button class="btn sec" id="a-del" type="button">Excluir este registro</button></div>`;

    // salvamento automático
    let tmr; const salvar = () => { clearTimeout(tmr); tmr = setTimeout(() => putArea(a), 350); };
    root.querySelectorAll("[data-f]").forEach(el => el.addEventListener("input", () => { a[el.dataset.f] = el.value; salvar(); }));
    root.querySelectorAll("input[data-grp]").forEach(el => el.addEventListener("change", () => { a[el.dataset.grp][el.dataset.k] = el.checked; salvar(); }));
    document.getElementById("a-casos").addEventListener("change", e => { a.casos = e.target.checked; salvar(); });
    root.querySelectorAll("[data-c]").forEach(el => el.addEventListener("input", () => { const cc = store.get("common", {}); cc[el.dataset.c] = el.value; store.set("common", cc); }));
    document.getElementById("a-del").addEventListener("click", async (e) => {
      const b = e.currentTarget;
      if (!b.dataset.confirm) { b.dataset.confirm = "1"; b.textContent = "Toque de novo para excluir"; setTimeout(() => { if (b.isConnected) { b.textContent = "Excluir este registro"; delete b.dataset.confirm; } }, 4000); return; }
      await delArea(a.id); toast("Registro excluído"); location.hash = "#/registrar";
    });

    // mapa
    const coordEl = document.getElementById("a-coord");
    let map = null, marker = null;
    function setPonto(lat, lng, zoom, recentrar = true) {
      a.lat = lat; a.lng = lng; if (zoom) a.zoom = zoom; a.mapa = null; salvar();
      coordEl.textContent = "Ponto marcado: " + fmtCoord(lat, lng) + ". Arraste o marcador ou toque no mapa para ajustar.";
      if (!map) return;
      if (!marker) { marker = L.marker([lat, lng], { draggable: true }).addTo(map); marker.on("dragend", () => { const p = marker.getLatLng(); setPonto(p.lat, p.lng, map.getZoom(), false); }); }
      else marker.setLatLng([lat, lng]);
      if (recentrar) map.setView([lat, lng], zoom || map.getZoom());
    }
    try {
      const L = await loadLeaflet();
      L.Icon.Default.imagePath = "vendor/leaflet/images/";
      map = L.map("a-map", { zoomControl: true }).setView(a.lat != null ? [a.lat, a.lng] : [-15.8, -47.9], a.lat != null ? a.zoom : 4);
      const sat = L.layerGroup([L.tileLayer(ESRI, { maxZoom: 19, attribution: ESRI_ATTR }), L.tileLayer(ESRI_LABELS, { maxZoom: 19 })]).addTo(map);
      const osm = L.tileLayer(OSM, { maxZoom: 19, attribution: "© OpenStreetMap" });
      L.control.layers({ "Satélite": sat, "Mapa": osm }, null, { position: "topright" }).addTo(map);
      map.on("click", e => setPonto(e.latlng.lat, e.latlng.lng, map.getZoom(), false));
      map.on("zoomend", () => { if (a.lat != null) { a.zoom = map.getZoom(); a.mapa = null; salvar(); } });
      if (a.lat != null) setPonto(a.lat, a.lng, a.zoom);
    } catch (e) { document.getElementById("a-map").innerHTML = `<p class="pending" style="margin:12px">Não foi possível carregar o mapa. Verifique a conexão.</p>`; }

    // busca de endereço
    const res = document.getElementById("a-res");
    async function buscar() {
      const q = document.getElementById("a-end").value.trim(); if (!q) return;
      res.innerHTML = `<p class="muted">Buscando…</p>`;
      try {
        const l = await geocode(q);
        if (!l.length) { res.innerHTML = `<p class="pending">Endereço não encontrado. Tente só rua, bairro e cidade, ou toque no mapa para marcar o ponto.</p>`; return; }
        res.innerHTML = l.map((r, i) => `<button type="button" class="result" data-i="${i}">${esc(r.display_name)}</button>`).join("");
        res.querySelectorAll(".result").forEach(b => b.addEventListener("click", () => {
          const r = l[+b.dataset.i]; const cu = cidadeUF(r.address);
          if (cu.municipio && !a.municipio) { a.municipio = cu.municipio; document.getElementById("a-mun").value = cu.municipio; }
          if (cu.uf && !a.uf) { a.uf = cu.uf; document.getElementById("a-uf").value = cu.uf; }
          setPonto(+r.lat, +r.lon, 18); res.innerHTML = "";
        }));
      } catch (e) { res.innerHTML = `<p class="pending">Sem conexão com o serviço de endereços. Toque no mapa para marcar o ponto.</p>`; }
    }
    document.getElementById("a-buscar").addEventListener("click", buscar);
    document.getElementById("a-end").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); buscar(); } });
    document.getElementById("a-gps").addEventListener("click", () => {
      if (!navigator.geolocation) { toast("Localização indisponível"); return; }
      toast("Obtendo localização…");
      navigator.geolocation.getCurrentPosition(async p => {
        setPonto(p.coords.latitude, p.coords.longitude, 18);
        try {
          const r = await reverse(p.coords.latitude, p.coords.longitude); const cu = cidadeUF(r.address);
          if (!a.endereco && r.display_name) { a.endereco = r.display_name; document.getElementById("a-end").value = r.display_name; }
          if (cu.municipio && !a.municipio) { a.municipio = cu.municipio; document.getElementById("a-mun").value = cu.municipio; }
          if (cu.uf && !a.uf) { a.uf = cu.uf; document.getElementById("a-uf").value = cu.uf; }
          salvar();
        } catch (e) { }
      }, () => toast("Não foi possível obter a localização"), { enableHighAccuracy: true, timeout: 15000 });
    });

    // fotos
    const box = document.getElementById("a-fotos"); const urls = [];
    async function desenharFotos() {
      urls.forEach(u => URL.revokeObjectURL(u)); urls.length = 0;
      const fs = await fotosDe(a.id);
      box.innerHTML = fs.length ? fs.map((f, i) => { const u = URL.createObjectURL(f.blob); urls.push(u); return `<div class="foto" data-id="${f.id}">
        <img src="${u}" alt="Foto ${i + 1}">
        <div class="fmeta"><b>Foto ${i + 1}</b> · ${fmtData(f.data, true)} <span class="muted">(${esc(f.dataFonte)})</span>${f.lat != null ? `<br><span class="muted">GPS: ${fmtCoord(f.lat, f.lng)}</span>` : ""}</div>
        <textarea class="t small" placeholder="O que a foto mostra? Ex.: nascente com água corrente, vista da rua X">${esc(f.legenda || "")}</textarea>
        <button type="button" class="link-del">Remover foto</button></div>`; }).join("") : `<p class="muted">Nenhuma foto ainda.</p>`;
      box.querySelectorAll(".foto").forEach(d => {
        const f = fs.find(x => x.id === d.dataset.id); let t2;
        d.querySelector("textarea").addEventListener("input", e => { f.legenda = e.target.value; clearTimeout(t2); t2 = setTimeout(() => putFoto(f), 350); });
        d.querySelector(".link-del").addEventListener("click", async e => {
          const b = e.currentTarget; if (!b.dataset.confirm) { b.dataset.confirm = "1"; b.textContent = "Toque de novo para remover"; return; }
          await delFoto(f.id); desenharFotos();
        });
      });
    }
    async function adicionar(files) {
      const fs = await fotosDe(a.id); let ordem = fs.length ? Math.max(...fs.map(f => f.ordem)) + 1 : 0; let semGps = 0;
      for (const file of files) {
        try { const p = await processarFoto(file); if (p.lat == null) semGps++; await putFoto({ id: uid(), area: a.id, ordem: ordem++, legenda: "", ...p }); }
        catch (e) { toast("Não foi possível ler uma das imagens"); }
      }
      putArea(a); desenharFotos();
      if (a.lat == null) { const comGps = (await fotosDe(a.id)).find(f => f.lat != null); if (comGps) { setPonto(comGps.lat, comGps.lng, 18); toast("Ponto marcado pela localização da foto"); } }
    }
    ["a-cam", "a-gal"].forEach(id => document.getElementById(id).addEventListener("change", e => { if (e.target.files.length) adicionar([...e.target.files]); e.target.value = ""; }));
    desenharFotos();
  };

  // ---------- Relatório ----------
  function listaMarcada(defs, obj) { return defs.filter(d => obj[d.k]).map(d => d.label); }
  function paragrafos(s) { return s.split(/\n\s*\n|\n/).map(p => p.trim()).filter(Boolean); }

  async function montarRelatorio(a, opts) {
    const c = store.get("common", {});
    const fotos = await fotosDe(a.id);
    let mapaURL = a.mapa;
    if (!mapaURL && a.lat != null && opts.mapa !== false) {
      try { mapaURL = await mapaEstatico(a.lat, a.lng, Math.min(a.zoom || 17, 18)); a.mapa = mapaURL; await putArea(a); } catch (e) { mapaURL = null; }
    }
    const fotoURLs = await Promise.all(fotos.map(f => blobToDataURL(f.blob)));
    const hoje = new Date();
    const fund = X.fundamentos.filter(f => f.sempre || f.quando(a));
    const carac = listaMarcada(X.caracteristicas, a.carac), ame = listaMarcada(X.ameacas, a.ameaca);
    const peds = X.pedidos.filter(p => a.pedidos[p.k] && (!p.quando || p.quando(a)));
    const local = [a.municipio, a.uf].filter(Boolean).join("/");
    const titulo = a.nome || a.endereco || "Área verde";
    const num = a.id.slice(-6).toUpperCase();
    const gm = a.lat != null ? `https://www.google.com/maps?q=${a.lat.toFixed(6)},${a.lng.toFixed(6)}` : "";
    const osm = a.lat != null ? `https://www.openstreetmap.org/?mlat=${a.lat.toFixed(6)}&mlon=${a.lng.toFixed(6)}#map=18/${a.lat.toFixed(6)}/${a.lng.toFixed(6)}` : "";
    let s = 0; const sec = t => `<h2>${++s}. ${esc(t)}</h2>`;
    const li = arr => arr.length ? `<ul>${arr.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="nd">Não informado.</p>`;
    const linha = (k, v) => v ? `<tr><th>${esc(k)}</th><td>${v}</td></tr>` : "";

    let h = `<header><p class="kicker">Relatório preliminar de registro de área verde</p><h1>${esc(titulo)}</h1>
      <p class="meta">Registro n.º ${num} · emitido em ${fmtData(hoje.getTime())}</p></header>`;
    if (a.destinatario) h += `<p><b>Ao(À):</b> ${esc(a.destinatario)}</p>`;
    h += `<p><b>Assunto:</b> Registro de área verde e pedido de providências${a.endereco ? " – " + esc(a.endereco) : ""}</p>`;
    h += sec("Apresentação") + `<p>${esc(X.apresentacao(a))}</p>`;
    h += sec("Identificação e localização") + `<table>${linha("Área", esc(a.nome))}${linha("Endereço ou referência", esc(a.endereco))}${linha("Município/UF", esc(local))}${linha("Coordenadas (lat.; long.)", a.lat != null ? esc(fmtCoord(a.lat, a.lng)) : "")}${linha("Zoneamento informado", esc(a.zoneamento))}${linha("Início do registro", fmtData(a.criado))}</table>`;
    if (mapaURL) h += `<figure><img src="${mapaURL}" alt="Imagem de satélite com o ponto marcado"><figcaption>Figura 1 – Localização indicada por quem fez o registro. ${esc(ESRI_ATTR)}.</figcaption></figure>`;
    if (gm) h += `<p class="links">Ver no mapa: <a href="${gm}">Google Maps</a> · <a href="${osm}">OpenStreetMap</a></p>`;
    h += sec("Características ambientais observadas") + li(carac);
    h += sec("Ameaças e intervenções observadas") + li(ame);
    h += sec("Relato");
    const rel = paragrafos(a.relato || ""), hist = paragrafos(a.historico || "");
    h += rel.length ? rel.map(p => `<p>${esc(p)}</p>`).join("") : `<p class="nd">Não informado.</p>`;
    if (hist.length) h += `<h3>História e uso da área</h3>` + hist.map(p => `<p>${esc(p)}</p>`).join("");
    h += sec("Registro fotográfico");
    h += fotos.length ? `<div class="fotos">` + fotos.map((f, i) => `<figure><img src="${fotoURLs[i]}" alt="Foto ${i + 1}"><figcaption><b>Foto ${i + 1}</b>${f.legenda ? " – " + esc(f.legenda) : ""}<br>Data: ${fmtData(f.data, true)} (${esc(f.dataFonte)})${f.lat != null ? `<br>Coordenadas: ${esc(fmtCoord(f.lat, f.lng))}` : ""}</figcaption></figure>`).join("") + `</div>` : `<p class="nd">Nenhuma fotografia anexada.</p>`;
    h += sec("Fundamentos jurídicos") + fund.map((f, i) => `<h3>${s}.${i + 1} ${esc(f.t)}</h3><p>${esc(f.x)}</p>`).join("");
    if (a.casos) h += sec(X.casos.titulo) + `<p>${esc(X.casos.intro)}</p><ul>${X.casos.itens.map(([n, t]) => `<li><b>${esc(n)}.</b> ${esc(t)}</li>`).join("")}</ul>`;
    if (peds.length) h += sec("Pedidos") + `<p>Diante do exposto, solicita-se:</p><ol type="a">${peds.map(p => `<li>${esc(p.x)}</li>`).join("")}</ol>`;
    h += `<div class="assin"><p>${esc(local || "[Local]")}, ${hoje.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" })}.</p>
      <p class="linha">${esc(c.nome || "[Nome de quem registra]")}${c.contato ? "<br>" + esc(c.contato) : ""}</p></div>`;
    h += `<p class="aviso">${esc(X.aviso)}</p>`;

    const css = `body{font:15px/1.55 Georgia,"Times New Roman",serif;color:#111;max-width:760px;margin:0 auto;padding:24px 20px;background:#fff}
      header{border-bottom:3px solid #1f3b2d;margin-bottom:14px;padding-bottom:8px}.kicker{font:700 12px/1.3 system-ui,sans-serif;text-transform:uppercase;letter-spacing:.06em;color:#1f3b2d;margin:0}
      h1{font:700 24px/1.2 system-ui,sans-serif;margin:6px 0}.meta{font:13px system-ui,sans-serif;color:#555;margin:0}
      h2{font:700 17px/1.3 system-ui,sans-serif;color:#1f3b2d;margin:24px 0 6px;break-after:avoid}h3{font:700 14.5px/1.3 system-ui,sans-serif;margin:14px 0 4px;break-after:avoid}
      p{margin:6px 0;text-align:justify}table{border-collapse:collapse;width:100%;font-size:14px}th,td{border:1px solid #ccc;padding:6px 8px;text-align:left;vertical-align:top}th{background:#f1f5f1;width:38%}
      figure{margin:10px 0;break-inside:avoid}img{max-width:100%;border:1px solid #ccc;display:block}figcaption{font:12.5px/1.4 system-ui,sans-serif;color:#333;margin-top:4px}
      .fotos{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:520px){.fotos{grid-template-columns:1fr}}
      .nd{color:#777;font-style:italic}.links{font:13px system-ui,sans-serif}a{color:#1f5a3a}
      .assin{margin-top:32px;break-inside:avoid}.linha{border-top:1px solid #111;display:inline-block;padding-top:4px;margin-top:40px;min-width:60%;text-align:left}
      .aviso{margin-top:28px;font:12px/1.45 system-ui,sans-serif;color:#555;border-top:1px solid #ccc;padding-top:8px}
      @media(max-width:600px){p{text-align:left}}@page{margin:18mm 16mm}@media print{body{padding:0}a{color:#111;text-decoration:none}}`;
    const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Relatório – ${esc(titulo)}</title><style>${css}</style></head><body>${h}</body></html>`;

    // versão em texto
    const L = [];
    L.push("RELATÓRIO PRELIMINAR DE REGISTRO DE ÁREA VERDE", titulo, `Registro n.º ${num} · emitido em ${fmtData(hoje.getTime())}`, "");
    if (a.destinatario) L.push("Ao(À): " + a.destinatario);
    L.push("Assunto: Registro de área verde e pedido de providências" + (a.endereco ? " – " + a.endereco : ""), "");
    let n = 0; const S = t => { L.push("", `${++n}. ${t.toUpperCase()}`); };
    S("Apresentação"); L.push(X.apresentacao(a));
    S("Identificação e localização");
    [["Área", a.nome], ["Endereço ou referência", a.endereco], ["Município/UF", local], ["Coordenadas", a.lat != null ? fmtCoord(a.lat, a.lng) : ""], ["Zoneamento informado", a.zoneamento], ["Mapa", gm]].forEach(([k, v]) => v && L.push(`${k}: ${v}`));
    S("Características ambientais observadas"); L.push(carac.length ? carac.map(x => "- " + x).join("\n") : "Não informado.");
    S("Ameaças e intervenções observadas"); L.push(ame.length ? ame.map(x => "- " + x).join("\n") : "Não informado.");
    S("Relato"); L.push(rel.length ? rel.join("\n\n") : "Não informado."); if (hist.length) L.push("", "História e uso da área:", hist.join("\n\n"));
    S("Registro fotográfico"); L.push(fotos.length ? fotos.map((f, i) => `Foto ${i + 1}${f.legenda ? " – " + f.legenda : ""} (${fmtData(f.data, true)}, ${f.dataFonte})`).join("\n") + "\n[fotos anexas]" : "Nenhuma fotografia anexada.");
    S("Fundamentos jurídicos"); fund.forEach((f, i) => L.push(`${n}.${i + 1} ${f.t}`, f.x, ""));
    if (a.casos) { S(X.casos.titulo); L.push(X.casos.intro); X.casos.itens.forEach(([nn, t]) => L.push(`- ${nn}. ${t}`)); }
    if (peds.length) { S("Pedidos"); L.push("Diante do exposto, solicita-se:"); peds.forEach((p, i) => L.push(`${"abcdefghij"[i]}) ${p.x}`)); }
    L.push("", `${local || "[Local]"}, ${hoje.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" })}.`, "", c.nome || "[Nome de quem registra]", c.contato || "", "", X.aviso);
    return { html, texto: L.join("\n"), titulo, temMapa: !!mapaURL, querMapa: a.lat != null };
  }

  T.pages.relatorio = (id) => `<div id="rel-root"><p class="muted" style="margin-top:16px">Montando o relatório…</p></div>`;
  T.pages.relatorio.after = async (id) => {
    const root = document.getElementById("rel-root");
    const a = await getArea(id).catch(() => null);
    if (!a) { root.innerHTML = `<p>Registro não encontrado.</p>`; return; }
    const r = await montarRelatorio(a, {});
    const nomeArq = "relatorio-" + (r.titulo.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "area") + ".html";
    root.innerHTML = `<p class="muted" style="margin-top:16px"><a href="#/area/${esc(id)}">‹ Voltar ao registro</a></p>
      <h1 style="margin-top:0">Relatório preliminar</h1>
      ${r.querMapa && !r.temMapa ? `<p class="pending">A imagem do mapa não pôde ser incluída (sem conexão?). O relatório traz as coordenadas e o link do mapa.</p>` : ""}
      <div class="sticky-actions top"><button class="btn" id="r-pdf">Imprimir / PDF</button><button class="btn sec" id="r-share">Compartilhar</button><button class="btn sec" id="r-dl">Baixar arquivo</button><button class="btn sec" id="r-txt">Copiar texto</button></div>
      <iframe id="r-frame" class="relframe" title="Relatório"></iframe>
      <h2>Próximos passos</h2><ol>${X.proximos.map(p => `<li>${esc(p)}</li>`).join("")}</ol>
      <p class="note">Revise o relatório antes de enviar. Confira as datas, as legendas das fotos e se o ponto no mapa está correto. Lista de verificação: <a href="#/etapa/7">Verificar antes de enviar</a>.</p>`;
    const fr = document.getElementById("r-frame");
    fr.srcdoc = r.html;
    fr.addEventListener("load", () => { try { fr.style.height = fr.contentDocument.documentElement.scrollHeight + 20 + "px"; } catch (e) { } });
    const file = () => new File([r.html], nomeArq, { type: "text/html" });
    document.getElementById("r-pdf").addEventListener("click", () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { toast("Use Baixar arquivo e imprima pelo navegador"); } });
    document.getElementById("r-dl").addEventListener("click", () => {
      const l = document.createElement("a"); l.href = URL.createObjectURL(file()); l.download = nomeArq; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 3000);
    });
    document.getElementById("r-txt").addEventListener("click", () => copy(r.texto, "Texto copiado (as fotos não vão junto)"));
    document.getElementById("r-share").addEventListener("click", async () => {
      const f = file();
      try {
        if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: "Relatório – " + r.titulo });
        else if (navigator.share) await navigator.share({ title: "Relatório – " + r.titulo, text: r.texto });
        else copy(r.texto, "Texto copiado (as fotos não vão junto)");
      } catch (e) { }
    });
  };
})();
