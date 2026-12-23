// Reglas de actualización, sin acceso a disco (ver INSTRUCCIONES.md)
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const plain = s => String(s ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const fail = m => { throw new Error(m); };
const decided = c => c.e.some(e => e[0] !== 0);
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export const leer = raw => JSON.parse(raw.slice(raw.indexOf("{")).trim().replace(/;$/, ""));
export const escribir = D => "window.__CARRERA__=" + JSON.stringify(D) + ";";
export const victorias = D => D.awards.reduce((n, a) => n + a.c.reduce((m, c) => m + c.e.filter(e => e[0] === 1).length, 0), 0);
const gala = (D, id) => D.awards.find(a => a.id === id) || fail(`No existe la gala '${id}'`);

export function pendientes(D, hoy) {
  const out = [`Hoy: ${hoy}. Datos con fecha: ${D.hoy}`];
  for (const a of [...D.awards].sort((x, y) => (x.d || "9").localeCompare(y.d || "9"))) {
    const sin = a.c.filter(c => !decided(c)).length;
    if (a.c.length && !sin) continue;
    out.push(`${a.d || "sin fecha"} | ${a.id} | ${a.n} | ${a.c.length ? sin + " categorias sin ganador" : "SIN NOMINADOS"}${a.d && a.d <= hoy ? " <<< YA CELEBRADA" : ""}`);
  }
  return out;
}
export function ver(D, id) {
  const a = gala(D, id), out = [`${a.id} | ${a.n} | fecha ${a.d || ""} | ${a.p}`];
  for (const c of a.c) { out.push(`[k=${c.k} p=${c.p}] ${c.n}`); for (const e of c.e) out.push(`    ${e[0]} | ${e[1] || ""} | ${e[2] || ""} | ${e[3].join(", ")}`); }
  return out;
}
export function buscar(D, texto) {
  const q = plain(texto), out = [];
  for (const [k, f] of Object.entries(D.films)) if (plain(`${k} ${f.t} ${f.o}`).includes(q)) out.push(`pelicula | ${k} | ${f.t} | ${f.o}`);
  for (const [k, p] of Object.entries(D.people)) if (plain(`${k} ${p.n}`).includes(q)) out.push(`persona | ${k} | ${p.n}`);
  return out;
}

// Modifica D y devuelve la lista de cambios; lanza un error si algo no cuadra.
export function aplicar(D, X, mainJs, hoy) {
  const log = [], antes = victorias(D);
  for (const k of Object.keys(X)) if (!["films", "people", "awards", "paises"].includes(k)) fail(`Clave desconocida: ${k}`);
  const claves = new Set(D.awards.flatMap(a => a.c.map(c => c.k)));
  const i = mainJs.indexOf("var GENERAL");
  if (i < 0) fail("No encuentro la lista de categorias en main.js");
  for (const m of mainJs.slice(i, mainJs.indexOf(".split", i)).matchAll(/[a-z0-9]+/g)) claves.add(m[0]);

  for (const [k, v] of Object.entries(X.films || {})) {
    if (own(D.films, k)) fail(`La pelicula '${k}' ya existe`);
    if (!/^[a-z0-9-]+$/.test(k) || !v.o || !v.t) fail(`Pelicula '${k}': id en minusculas y con guiones, y campos o y t`);
    D.films[k] = v; log.push(`Pelicula nueva: ${v.t}`);
  }
  for (const [k, v] of Object.entries(X.people || {})) {
    if (own(D.people, k)) fail(`La persona '${k}' ya existe`);
    if (!/^[a-z0-9-]+$/.test(k) || !v.n) fail(`Persona '${k}': id en minusculas y con guiones, y campo n`);
    D.people[k] = v; log.push(`Persona nueva: ${v.n}`);
  }
  for (const [k, v] of Object.entries(X.paises || {})) {
    if (!own(D.films, k)) fail(`La pelicula '${k}' no existe`);
    if (D.films[k].pais) fail(`La pelicula '${k}' ya tiene pais`);
    if (typeof v !== "string" || !v.trim()) fail(`Pais vacio en '${k}'`);
    D.films[k].pais = v; log.push(`Pais de ${D.films[k].t}: ${v}`);
  }
  const entrada = (e, w) => {
    if (!Array.isArray(e) || e.length !== 4 || !Array.isArray(e[3])) fail(`${w}: cada candidatura es [estado, idPelicula, texto, [idsPersonas]]`);
    if (![0, 1, 2].includes(e[0])) fail(`${w}: estado no valido`);
    if (e[1] && !own(D.films, e[1])) fail(`${w}: pelicula desconocida '${e[1]}'`);
    if (!e[1] && !e[2]) fail(`${w}: candidatura vacia`);
    for (const p of e[3]) if (!own(D.people, p)) fail(`${w}: persona desconocida '${p}'`);
  };
  for (const u of X.awards || []) {
    for (const k of Object.keys(u)) if (!["id", "d", "nominados", "ganadores"].includes(k)) fail(`Clave desconocida en ${u.id}: ${k}`);
    const a = gala(D, u.id);
    if (own(u, "d")) {
      const t = new Date(u.d + "T00:00:00Z");
      if (!/^20\d\d-\d\d-\d\d$/.test(u.d) || isNaN(t) || t.toISOString().slice(0, 10) !== u.d) fail(`${a.id}: fecha no valida`);
      if (a.d !== u.d) { log.push(`${a.s}: fecha ${a.d || "sin poner"} -> ${u.d}`); a.d = u.d; }
    }
    if (own(u, "nominados")) {
      if (a.c.some(decided)) fail(`${a.id}: ya tiene ganadores, no se pueden sustituir sus nominados`);
      if (u.nominados.length < a.c.length) fail(`${a.id}: la lista nueva tiene menos categorias que la actual`);
      for (const c of u.nominados) {
        const w = `${a.id} / ${c.n}`;
        if (!c.n || ![0, 1].includes(c.p) || !Array.isArray(c.e) || !c.e.length) fail(`${w}: faltan n, p o e`);
        if (!claves.has(c.k)) fail(`${w}: clave de categoria desconocida '${c.k}'`);
        c.e.forEach(e => entrada(e, w));
        if (/^(internacional|top5int)$/.test(c.k)) for (const e of c.e) if (!e[1] || !D.films[e[1]].pais) fail(`${w}: falta el pais de '${e[1] || e[2]}' (ponlo en paises, o en pais si la ficha es nueva)`);
        if (/^(guion|debutguion|(fotografia|montaje|arte|musica|vestuario|maquillaje|sonido|efectos)$)/.test(c.k)) for (const e of c.e) if (!String(e[2] || "").trim()) fail(`${w}: falta el nombre de la persona nominada por '${e[1]}'`);
      }
      a.c = u.nominados; log.push(`${a.s}: ${a.c.length} categorias cargadas`);
    }
    if (own(u, "ganadores")) {
      const nuevos = [];
      for (const g of u.ganadores) {
        const w = `${a.id} / ${g.cat}`, cs = a.c.filter(c => c.n === g.cat);
        if (cs.length !== 1) fail(`${w}: no encuentro esa categoria (usa el nombre exacto de ver)`);
        if (decided(cs[0])) fail(`${w}: ya tiene ganador`);
        if (!own(g, "film") && !own(g, "persona") && !own(g, "texto")) fail(`${w}: indica film, persona o texto`);
        const hit = cs[0].e.filter(e => (!own(g, "film") || e[1] === g.film) && (!own(g, "persona") || e[3].includes(g.persona)) && (!own(g, "texto") || e[2] === g.texto));
        if (hit.length !== 1) fail(`${w}: coinciden ${hit.length} candidaturas y debe ser exactamente 1`);
        nuevos.push(hit[0]);
        log.push(`${a.s}, ${g.cat}: gana ${[hit[0][2], hit[0][1] && D.films[hit[0][1]].t].filter(Boolean).join(", ")}`);
      }
      nuevos.forEach(e => { e[0] = 1; }); // al final, para admitir premios compartidos
    }
    if (a.c.some(c => c.e.some(e => e[0] === 1)) && (!a.d || a.d > hoy)) fail(`${a.id}: tiene ganadores pero su fecha es '${a.d || ""}'; corrige d`);
  }
  D.hoy = hoy;
  log.push(`Premios ganados: ${antes} -> ${victorias(D)}`);
  return log;
}

export function paginas(html, hoy, sello) {
  const [y, m, d] = hoy.split("-");
  return html.replace(/Datos actualizados el [^.]*\./, `Datos actualizados el ${+d} de ${MESES[m - 1]} de ${y}.`)
    .replace(/datos\.js\?v=[\w-]+/g, `datos.js?v=${sello}`);
}
