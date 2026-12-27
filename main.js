(function () {
  "use strict";
  var D = window.__CARRERA__;
  if (!D) return;
  var Q = window.__PREDICCION__ || { preseleccion: {}, quinielas: {}, titulos: {} };
  var F = D.films, P = D.people, A = D.awards, TODAY = D.hoy;
  /* por fecha; las que aún no la han anunciado, al final */
  A.sort(function (x, y) { return (x.d || "9") < (y.d || "9") ? -1 : (x.d || "9") > (y.d || "9") ? 1 : 0; });
  Object.keys(F).forEach(function (k) { if (!F[k].t) F[k].t = F[k].o || k; });
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var MES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  function fecha(d, y) { if (!d) return "Fecha por confirmar"; var p = d.split("-"); return (+p[2]) + " de " + MES[p[1] - 1] + (y ? " de " + p[0] : ""); }
  function plural(n, a, b) { return n + " " + (n === 1 ? a : b); }
  function safe(fn, n) { try { fn(); } catch (e) { console.warn("[" + n + "]", e); } }

  /* fechas clave de las galas que aún no tienen nominados */
  var CLAVES = {
    oscars: [["11 a 15 de enero", "Votación de las nominaciones"], ["21 de enero", "Anuncio de los nominados"], ["25 de febrero a 4 de marzo", "Votación final"], ["14 de marzo", "Gala en el Dolby Theatre, presentada por Conan O'Brien"]],
    bafta: [["7 de enero", "Listas de preseleccionados"], ["19 de enero", "Anuncio de los nominados"], ["21 de febrero", "Gala en Londres"]],
    dga: [["7 de enero", "Nominados a mejor dirección de largometraje"], ["30 de enero", "Gala en el Beverly Hilton"]],
    sag: [["6 de enero", "Anuncio de los nominados"], ["28 de febrero", "Gala, en directo por Netflix"]],
    wga: [["8 de enero", "Anuncio de los nominados"], ["13 de febrero", "Anuncio de los ganadores"]],
    ace: [["8 de enero", "Anuncio de los nominados"], ["6 de febrero", "Anuncio de los ganadores"]],
    asc: [["12 de enero", "Anuncio de los nominados"], ["7 de marzo", "Anuncio de los ganadores"]],
    adg: [["7 de enero", "Anuncio de los nominados"], ["27 de febrero", "Anuncio de los ganadores"]],
    cas: [["12 de enero", "Anuncio de los nominados"], ["6 de marzo", "Anuncio de los ganadores"]],
    mpse: [["11 de enero", "Anuncio de los nominados"], ["7 de marzo", "Anuncio de los ganadores"]],
    ves: [["19 de enero", "Anuncio de los nominados"], ["17 de febrero", "Anuncio de los ganadores"]],
    gms: [["19 de enero", "Anuncio de los nominados"], ["21 de febrero", "Anuncio de los ganadores"]],
    sdsa: [["4 de enero", "Anuncio de los nominados"], ["21 de febrero", "Anuncio de los ganadores"]],
    soc: [["19 de enero", "Anuncio de los nominados"], ["6 de marzo", "Anuncio de los ganadores"]],
    david: [["10 a 20 de febrero", "Votación de los nominados"], ["5 a 19 de marzo", "Votación final"], ["Primavera de 2027", "Gala, con fecha por confirmar"]],
    lola: [["Marzo de 2027", "Anuncio de los nominados, por confirmar"], ["Abril de 2027", "Gala, con fecha por confirmar"]],
    dorian: [["7 de enero", "Anuncio de los nominados"], ["19 de enero", "Anuncio de los ganadores"]],
    ofcs: [["11 de enero", "Anuncio de los nominados"], ["25 de enero", "Anuncio de los ganadores"]]
  };
  /* orden y nombre de las categorías comunes a varias galas */
  var CATS = [["pelicula", "Mejor película"], ["direccion", "Mejor dirección"], ["actor", "Mejor actor"], ["actriz", "Mejor actriz"], ["actorsec", "Mejor actor de reparto"], ["actrizsec", "Mejor actriz de reparto"], ["revelacion", "Interpretación revelación"], ["joven", "Intérprete joven"], ["reparto", "Mejor reparto"], ["guionor", "Guion original"], ["guionad", "Guion adaptado"], ["fotografia", "Fotografía"], ["montaje", "Montaje"], ["musica", "Banda sonora"], ["cancion", "Canción"], ["arte", "Diseño de producción"], ["vestuario", "Vestuario"], ["maquillaje", "Maquillaje"], ["sonido", "Sonido"], ["efectos", "Efectos visuales"], ["stunts", "Especialistas"], ["animacion", "Animación"], ["documental", "Documental"], ["internacional", "Película internacional"], ["primera", "Ópera prima / Dirección novel"]];
  var ACT = { actor: 1, actriz: 1, protagonista: 1, actorsec: 1, actrizsec: 1, secundario: 1, revelacion: 1, revactor: 1, revactriz: 1, joven: 1, jovenm: 1, jovenf: 1, joint: 1, voz: 1, canlead: 1, cansup: 1, comedp: 1 };

  /* orden general de las categorías en todas las galas; las que no tenga una gala se saltan */
  var GENERAL = ("pelicula top10 drama comedia top10ind direccion actor actriz protagonista joint actor+ actriz+ comedp actorsec actrizsec secundario actorsec+ actrizsec+ " +
    "guionor guionad guion mujerdir pormujer mujerguion libro inglesa irlandesa internacional top5int europea iberoamericana nocatalana coprod fotografia montaje arte musica " +
    "cancion vestuario maquillaje sonido efectos animacion casting " +
    "documental docindie top5doc reparto pareja usomusica supmus stunts mujerstunt produccion tecnico revelacion revactor revactriz joven jovenm jovenf jovenuk voz mocap interpterror " +
    "primera primeraint debut debutguion debutdoc prodrev indie ukfilm canfilm candoc canlead cansup genero terror accion remake escena villano animal " +
    "corto cortouk cortoanim cortodoc scifi familiar lgbtq vision olvidada personaje sobremujeres igualdad rosie shelly baker morley social friedman elainemay cheesesteak honor").split(" ");
  function rango(k) { var i = GENERAL.indexOf(k); return i < 0 ? 999 : i; }
  CATS.sort(function (x, y) { return rango(x[0]) - rango(y[0]); });
  /* orden propio de los Globos de Oro, que manda sobre el general */
  var ORDEN = {
    globos: ["Mejor película (drama)", "Mejor película (comedia o musical)", "Mejor dirección", "Mejor actor (drama)", "Mejor actriz (drama)", "Mejor actor (comedia o musical)", "Mejor actriz (comedia o musical)", "Mejor actor de reparto", "Mejor actriz de reparto", "Mejor película de habla no inglesa", "Mejor guion", "Mejor banda sonora", "Mejor canción original", "Mejor película de animación", "Logro cinematográfico y en taquilla"]
  };
  A.forEach(function (a) {
    var o = ORDEN[a.id], conDrama = a.c.some(function (c) { return c.k === "drama"; });
    var pos = function (c) {
      if (o) { var i = o.indexOf(c.n); return i < 0 ? 99 : i; }
      /* drama y comedia separados: primero la pareja de drama y luego la de comedia */
      var com = /comedia o musical/.test(c.n) && c.k !== "comedia" ? "+" : "";
      return rango(c.k === "comedia" && !conDrama ? "genero" : c.k + com);
    };
    a.c.sort(function (x, y) { return pos(x) - pos(y); });
    /* el ganador, siempre el primero */
    a.c.forEach(function (c) { c.e.sort(function (x, y) { return (y[0] === 1) - (x[0] === 1); }); });
  });
  /* índice de victorias y candidaturas */
  var idx = { f: {}, p: {} };
  function hit(t, id, rec) { (idx[t][id] = idx[t][id] || { w: [], n: [], act: 0 })[rec.st === 1 ? "w" : "n"].push(rec); if (rec.st === 1 && ACT[rec.c.k]) idx[t][id].act++; }
  A.forEach(function (a) {
    /* celebrada = ha llegado su fecha y ya hay ganadores cargados */
    a.past = !!a.d && a.d <= TODAY && a.c.some(function (c) { return c.e.some(function (e) { return e[0] > 0; }); });
    a.c.forEach(function (c) {
      c.e.forEach(function (e) {
        var rec = { a: a, c: c, e: e, st: e[0] };
        if (e[1]) hit("f", e[1], rec);
        e[3].forEach(function (p) { hit("p", p, rec); });
      });
    });
  });
  function wins(t, id) { return idx[t][id] ? idx[t][id].w.length : 0; }
  function ranking(t, n, fn) { return Object.keys(idx[t]).map(function (id) { return [id, fn ? fn(idx[t][id]) : idx[t][id].w.length]; }).filter(function (x) { return x[1] > 0; }).sort(function (a, b) { return b[1] - a[1] || (idx[t][b[0]].n.length - idx[t][a[0]].n.length); }).slice(0, n); }

  function name(t, id) { return t === "f" ? F[id].t : P[id].n; }
  /* persona sin foto: película (con cartel) por la que aparece */
  function filmOf(id) {
    var x = idx.p[id], r = x && x.w.concat(x.n).filter(function (r) { return r.e[1] && F[r.e[1]].i; })[0];
    return r && r.e[1];
  }
  function pic(t, id, label, film) {
    if (t === "p" && id && !P[id].i) {
      film = film && F[film].i ? film : filmOf(id);
      if (film) return pic("f", film);
    }
    var o = id && (t === "f" ? F[id] : P[id]);
    if (o && o.i) return '<img loading="lazy" decoding="async" src="assets/' + (t === "f" ? "cine/" : "gente/") + esc(o.i) + '" alt="' + esc((t === "f" ? "Cartel de " : "") + name(t, id)) + '" data-ph="' + esc(name(t, id)) + '">';
    return '<span class="ph">' + esc(label || (o ? name(t, id) : "")) + "</span>";
  }
  document.addEventListener("error", function (ev) {
    var i = ev.target; if (!i || i.tagName !== "IMG" || !i.dataset.ph) return;
    var s = document.createElement("span"); s.className = "ph"; s.textContent = i.dataset.ph; i.replaceWith(s);
  }, true);

  function card(c, e, tag) {
    var person = c.p && e[2], t, id, title, sub;
    if (person) {
      id = e[3].filter(function (x) { return P[x].i; })[0] || e[3][0]; t = "p"; title = e[2]; sub = e[1] ? F[e[1]].t : "";
      if (!id && e[1]) { t = "f"; id = e[1]; }
    } else { t = "f"; id = e[1]; title = id ? F[id].t : e[2]; sub = id && !/^(pelicula|drama|comedia|animacion|documental|top5doc|candoc|reparto|stunts)$/.test(c.k) ? e[2] : ""; } /* en estas, solo el título */
    if (id && t === "f" && /^(internacional|top5int)$/.test(c.k)) sub = F[id].pais || ""; /* solo el país al que representa */
    return '<button type="button" class="card' + (e[0] === 1 ? " win" : e[0] === 2 ? " pick" : "") + '"' + (id ? ' data-t="' + t + '" data-id="' + esc(id) + '"' : "") + '><span class="pic"><span>' + pic(t, id, title, e[1]) + "</span></span>" +
      (tag ? '<span class="tag">' + esc(tag) + "</span>" : "") + "<strong>" + esc(title) + "</strong>" + (sub ? "<small>" + esc(sub) + "</small>" : "") + "</button>";
  }

  /* ---- portada: anillo 3D ---- */
  function initReel() {
    var ring = $("[data-ring]"), reel = $("[data-reel]"), cap = $("[data-reel-cap]");
    var top = ranking("f", 60).filter(function (x) { return F[x[0]].i; }).slice(0, 12), n = top.length, step = 360 / n;
    if (!n) return;
    ring.innerHTML = top.map(function (x) { return '<button type="button" class="reel-item" data-t="f" data-id="' + esc(x[0]) + '" aria-label="' + esc(F[x[0]].t + ", " + plural(x[1], "premio", "premios")) + '"><img src="assets/cine/' + esc(F[x[0]].i) + '" alt="" data-ph="' + esc(F[x[0]].t) + '"><b>' + x[1] + "</b></button>"; }).join("");
    var items = $$(".reel-item", ring), R = 0, ang = 0, vel = 0, drag = null, moved = 0, last = -1, visible = true, held = false;
    function size() { var w = items[0].offsetWidth; R = Math.round((w + 26) / 2 / Math.tan(Math.PI / n)); items.forEach(function (it, i) { it.style.transform = "rotateY(" + i * step + "deg) translateZ(" + R + "px)"; }); }
    function draw() {
      ring.style.transform = "translateZ(" + -R + "px) rotateX(-4deg) rotateY(" + ang + "deg)";
      var best = 0, bd = 999;
      items.forEach(function (it, i) { var d = Math.abs((((i * step + ang) % 360) + 540) % 360 - 180); it.style.setProperty("--shade", Math.min(.82, d / 105).toFixed(2)); it.tabIndex = d < 60 ? 0 : -1; if (d < bd) { bd = d; best = i; } });
      if (best !== last) { last = best; cap.innerHTML = "<b>" + esc(F[top[best][0]].t) + "</b>, " + plural(top[best][1], "premio", "premios") + " hasta hoy"; }
    }
    var lt = 0;
    function loop(t) { var dt = Math.min(50, t - lt); lt = t; if (visible) { if (!drag) { ang += vel * dt / 16; vel *= .95; if (!calm && !held && Math.abs(vel) < .05) ang -= dt * .006; } draw(); } requestAnimationFrame(loop); }
    size(); draw(); addEventListener("resize", size); requestAnimationFrame(loop);
    cap.removeAttribute("aria-live");
    reel.addEventListener("pointerdown", function (e) { drag = { x: e.clientX }; moved = 0; vel = 0; });
    addEventListener("pointermove", function (e) { if (!drag) return; var dx = e.clientX - drag.x; drag.x = e.clientX; moved += Math.abs(dx); if (moved > 6) reel.classList.add("is-drag"); ang += dx * .16; vel = dx * .16; });
    function up() { drag = null; reel.classList.remove("is-drag"); }
    addEventListener("pointerup", up); addEventListener("pointercancel", up);
    reel.addEventListener("click", function (e) { if (moved > 6) { e.stopPropagation(); e.preventDefault(); } }, true);
    reel.addEventListener("mouseover", function () { held = true; }); reel.addEventListener("mouseout", function () { held = false; });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(reel);
  }

  function initCount() {
    var end = Date.UTC(2027, 2, 14), now = new Date(), d = Math.round((end - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
    if (d > 0) { $("[data-days]").textContent = d; if (d === 1) $("[data-days-label]").textContent = "día para los Oscars, el 14 de marzo de 2027"; }
    else { $("[data-days]").textContent = ""; $("[data-days-label]").textContent = d === 0 ? "Esta noche se entregan los Oscars" : "Los Oscars se entregaron el 14 de marzo de 2027"; }
  }

  /* ---- calendario ---- */
  var main = { oscars: 1, globos: 1, bafta: 1, cca: 1, goya: 1 };
  function bestOf(a) { var c = a.c.filter(function (c) { return c.k === "pelicula"; })[0]; return c && c.e[0] && c.e[0][0] === 1 ? c.e[0] : null; }
  function initCal() {
    var L = A.filter(function (a) { return a.d; }), past = L.filter(function (a) { return a.past; }).length;
    $("[data-cal-sum]").textContent = plural(past, "gala celebrada", "galas celebradas") + " y " + (A.length - past) + " por delante" + (A.length > L.length ? ", " + (A.length - L.length) + " con fecha por confirmar" : "") + ". Toca una para ver sus premios.";
    $("[data-track]").innerHTML = L.map(function (a) {
      var b = a.past && bestOf(a), s = b ? "Ganó " + F[b[1]].t : a.past ? "Ganadores anunciados" : a.c.length ? "Nominados anunciados" : "Sin nominados todavía";
      return '<li class="stop' + (a.past ? " is-past" : "") + (main[a.id] ? " is-big" : "") + '"><button type="button" data-go="' + a.id + '"><time datetime="' + a.d + '">' + fecha(a.d) + "</time><strong>" + esc(a.s) + "</strong><span>" + esc(s) + "</span></button></li>";
    }).join("");
    var tr = $("[data-track]"), nx = $(".stop:not(.is-past)", tr);
    if (nx) { tr.style.scrollBehavior = "auto"; tr.scrollLeft = Math.max(0, nx.offsetLeft - innerWidth * .45); tr.style.scrollBehavior = ""; }
    $("[data-cal-prev]").onclick = function () { tr.scrollLeft -= tr.clientWidth * .7; };
    $("[data-cal-next]").onclick = function () { tr.scrollLeft += tr.clientWidth * .7; };
  }

  /* ---- explorador ---- */
  var state = { mode: "gala", gala: "globos", cat: "pelicula" };
  function galaHTML(a) {
    var st = a.past ? "Ganadores anunciados" : a.c.length ? "Nominados, a la espera de ganador" : "Nominados por anunciar";
    var h = '<div class="gala"><div><h3>' + esc(a.n) + "</h3><p>" + fecha(a.d, 1) + ", " + esc(a.p) + '</p></div><p class="state">' + st + "</p></div>";
    if (!a.c.length) {
      return h + '<div class="wait"><p>Aquí aparecerán los nominados y ganadores en cuanto se anuncien.</p><dl>' + (CLAVES[a.id] || []).map(function (k) { return "<dt>" + k[0] + "</dt><dd>" + esc(k[1]) + "</dd>"; }).join("") + "</dl></div>";
    }
    /* galas que solo anuncian ganador: mosaico con la categoría sobre cada nombre */
    var solo = function (c) { return c.e.every(function (e) { return e[0] === 1; }); }, only = a.c.filter(solo), rest = a.c.filter(function (c) { return !solo(c); });
    if (only.length < a.c.length * .7) { only = []; rest = a.c; }
    /* en el resto, primero todos los ganadores juntos y después cada categoría con sus nominados */
    var ganan = only.length ? "" : a.c.map(function (c) { return gana(c).map(function (e) { return card(c, e, c.n); }).join(""); }).join("");
    if (ganan) ganan = '<article class="row resumen"><div><h4>Quién ha ganado</h4><p>Los ganadores de cada categoría</p></div><div class="cards">' + ganan + '</div></article><div class="bloque"><h3>Categoría por categoría</h3><p>Quién ganó cada premio y quién estaba nominado.</p></div>';
    return h + '<div class="rows">' + ganan + (only.length ? '<div class="cards wall">' + only.map(function (c) { return c.e.map(function (e) { return card(c, e, c.n); }).join(""); }).join("") + "</div>" : "") + rest.map(function (c) { return rowHTML(c.n, c, a); }).join("") + "</div>";
  }
  function note(c, a) {
    var w = c.e.filter(function (e) { return e[0] === 1; }).length, s = c.e.filter(function (e) { return e[0] === 2; }).length, n = c.e.length - w - s;
    if (s) return "Selección del año";
    if (!w) return plural(n, "nominado", "nominados");
    if (!n) return w > 1 ? "Premio compartido" : "Solo se anuncia el ganador";
    if (a && /^(lafca|afcc|sefca|pfcc|dfcc|wfcc)$/.test(a.id)) return n > 1 ? "Con sus finalistas" : "Con su finalista";
    return (w > 1 ? w + " ganadores y " : "Ganador y ") + plural(n, "nominado", "nominados");
  }
  function rowHTML(t, c, a, sub) { return '<article class="row"><div><h4>' + esc(t) + "</h4><p>" + esc(sub || note(c, a)) + '</p></div><div class="cards">' + c.e.map(function (e) { return card(c, e); }).join("") + "</div></article>"; }
  /* orden de los premios en el selector por premio; al ver por categoría mandan PESOCAT y PRIMERO */
  var PESO = ("oscars globos bafta cca sag dga pga wga ace asc adg cdg muahs cas mpse ves csa scl gms sdsa bsc soc nyfcc lafca nbr gotham spirit efa satellite astra " +
    "cfca bsfc lfcc sfbafcc tfca wafca nyfco bifa sfcs sdfcs dfw afca slfca ffcc gafca goya cesar david lola forque gaudi feroz lumieres " +
    "nsfc sefca afcc kcfcc mmcg pcc pfcs ifja lvfcs bofca pfcc mnfca ufca hfcs ncfca cofca mcfca ofcc dfcs ntfca cic hawaii iowafca portland njfcc pittfca gwnyfca cacf prca ukfca dorian ofcs aafca awfj bfcc oaffc wfcc dfcc vfcc leja pifc dfca cec").split(" ");
  /* selector por premio: anglosajones, críticos (por orden alfabético) y europeos */
  var EUROPEOS = { efa: 1, goya: 1, cesar: 1, david: 1, lola: 1, lumieres: 1 };
  var ENSELECTOR = { pcc: "Críticos de Phoenix", pfcs: "Sociedad de Críticos de Phoenix" }; /* nombres solo para el selector por premio */
  function grupos() {
    var g = [["De habla inglesa", []], ["Críticos de habla inglesa", []], ["Europeos", []]];
    PORPESO.forEach(function (a) { g[a.t === "espana" || EUROPEOS[a.id] ? 2 : a.t === "critica" ? 1 : 0][1].push([a.id, ENSELECTOR[a.id] || a.s]); });
    var FIJOS = { nbr: -5, nyfcc: -4, lafca: -3, cfca: -2, bsfc: -1, wfcc: 1, oaffc: 2, awfj: 3, pifc: 4, leja: 5, aafca: 6, bfcc: 7, dorian: 8 }; /* los primeros y los últimos; el resto, alfabético */
    g[1][1].sort(function (x, y) { return (FIJOS[x[0]] || 0) - (FIJOS[y[0]] || 0) || x[1].localeCompare(y[1], "es"); });
    return g;
  }
  function peso(a) { var i = PESO.indexOf(a.id); return i < 0 ? 999 : i; }
  var PORPESO = A.slice().sort(function (x, y) { return peso(x) - peso(y); });
  /* al ver por categoría: peso de cada premio de cara a los Oscars, de mayor a menor.
     Gremios y grandes premios, críticos influyentes, resto de críticos y, al final, premios nacionales europeos */
  var PESOCAT = ("oscars pga dga sag bafta globos cca wga ace asc adg cdg muahs cas mpse ves csa scl gms sdsa bsc soc nyfcc lafca nbr nsfc gotham spirit satellite astra " +
    "cfca dfw wafca pcc pfcs bsfc sfbafcc tfca lfcc sefca nyfco efa bifa afcc sdfcs sfcs afca slfca ffcc pfcc ofcs bofca lvfcs kcfcc gafca mmcg hfcs ncfca cofca mnfca ifja njfcc ufca " +
    "dfcs ntfca mcfca ofcc cic iowafca portland pittfca gwnyfca cacf hawaii prca aafca dorian awfj bfcc wfcc oaffc leja ukfca dfcc vfcc pifc dfca " +
    "cesar david lola goya lumieres gaudi feroz forque cec").split(" ");
  /* los que más pesan en cada categoría, por delante del orden anterior */
  var PRIMERO = {
    direccion: "oscars dga bafta globos cca", actor: "oscars sag bafta globos cca", actriz: "oscars sag bafta globos cca", actorsec: "oscars sag bafta globos cca", actrizsec: "oscars sag bafta globos cca",
    reparto: "oscars sag csa bafta cca", guionor: "oscars wga bafta globos cca", guionad: "oscars wga bafta globos cca",
    fotografia: "oscars asc bafta cca bsc soc", montaje: "oscars ace bafta cca", arte: "oscars adg bafta cca sdsa", vestuario: "oscars cdg bafta cca", maquillaje: "oscars muahs bafta cca",
    sonido: "oscars cas mpse bafta cca", efectos: "oscars ves bafta cca", musica: "oscars bafta globos cca scl", cancion: "oscars globos cca scl gms",
    animacion: "oscars pga bafta globos cca", documental: "oscars pga dga bafta", internacional: "oscars bafta globos cca efa", primera: "oscars dga bafta", stunts: "oscars sag cca ves"
  };
  function porCategoria(k) {
    var orden = (PRIMERO[k] || "oscars").split(" ").concat(PESOCAT);
    var pos = function (a) { var i = orden.indexOf(a.id); return i < 0 ? 999 : i; };
    return A.slice().sort(function (x, y) { return pos(x) - pos(y); });
  }
  /* categorías únicas que, al ver por categoría, se reparten: interpretación entre actor y actriz, guion entre original y adaptado */
  var REPARTE = { protagonista: { actor: "H", actriz: "M" }, secundario: { actorsec: "H", actrizsec: "M" }, guion: { guionor: "O", guionad: "A" } };
  /* galas cuya comedia no cuenta como mejor película al ver por categoría */
  var COMEDIA_APARTE = { slfca: 1, cca: 1, pcc: 1, lvfcs: 1 };
  function parte(c, k, a) {
    if (k === "pelicula" && c.k === "comedia" && COMEDIA_APARTE[a.id]) return null;
    if (c.k === k || k === "pelicula" && (c.k === "drama" || c.k === "comedia") || k === "primera" && c.k === "debut") return c;
    var g = REPARTE[c.k] && REPARTE[c.k][k]; if (!g) return null;
    var e = c.e.filter(function (e) { return c.k === "guion" ? F[e[1]].gu === g : e[3].some(function (p) { return P[p].g === g; }); });
    return e.length ? { k: k, p: c.p, n: c.n, e: e, de: c } : null;
  }
  function gana(c) { return c.e.filter(function (e) { return e[0] === 1; }); }
  function subCat(c, a, label) {
    var pre = c.de ? (c.de.k === "guion" ? "Categoría única para original y adaptado. " : "Categoría única para actores y actrices. ") : c.n !== label ? c.n + ". " : "", otro = c.de && !gana(c).length && gana(c.de);
    return pre + (a.past ? "" : fecha(a.d) + ". ") + (c.de && c.de.e.length > 1 && c.e.length === 1 && gana(c).length ? "Con premio" : note(c, a)) + (otro && otro.length ? (otro.length > 1 ? ". Ganaron " : ". Ganó ") + otro.map(function (e) { return c.de.k === "guion" ? F[e[1]].t : e[2]; }).join(" y ") : "");
  }
  /* cuántos premios lleva cada película (o cada persona, con su película) en esta categoría */
  function recuento(done) {
    var n = {}, L = [];
    done.forEach(function (x) {
      gana(x[1]).forEach(function (e) {
        var per = x[1].p && e[2], id = (per ? e[3].slice().sort().join("+") || e[2] : "") + "|" + e[1];
        if (!n[id]) { n[id] = { c: 0, t: per ? e[2] : name("f", e[1]), s: per && e[1] ? name("f", e[1]) : "", d: per && e[3][0] ? ["p", e[3][0]] : ["f", e[1]] }; L.push(n[id]); }
        n[id].c++;
      });
    });
    L.sort(function (a, b) { return b.c - a.c || a.t.localeCompare(b.t, "es"); });
    return '<article class="row"><div><h4>Número de premios</h4><p>Solo en esta categoría</p></div><ul class="tally">' + L.map(function (r) {
      return '<li><button type="button" data-t="' + r.d[0] + '" data-id="' + esc(r.d[1]) + '">' + esc(r.t) + (r.s ? " <small>(" + esc(r.s) + ")</small>" : "") + "</button> - <b>" + r.c + "</b></li>";
    }).join("") + "</ul></article>";
  }
  function catHTML(k) {
    var label = CATS.filter(function (c) { return c[0] === k; })[0][1], all = [], done = [], open = 0;
    porCategoria(k).forEach(function (a) { a.c.forEach(function (x) { var c = parte(x, k, a); if (!c) return; all.push([a, c]); if (gana(c).length) done.push([a, c]); else if (!gana(x).length) open++; }); });
    var h = '<div class="gala"><div><h3>' + esc(label) + "</h3><p>" + plural(done.length, "premio entregado", "premios entregados") + " y " + open + ' por decidir</p></div></div><div class="rows porcat">';
    if (done.length) {
      h += '<article class="row"><div><h4>Quién ha ganado</h4><p>Por importancia de cara a los Oscars</p></div><div class="cards">' + done.map(function (x) { return x[1].e.filter(function (e) { return e[0] === 1; }).map(function (e) { return card(x[1], e, x[0].s + (x[1].k === "drama" || x[1].k === "comedia" ? " (" + x[1].k + ")" : "")); }).join(""); }).join("") + "</div></article>" + recuento(done);
    }
    /* primero los que aún no tienen ganador, con su aviso; después los ya entregados */
    var falta = function (x) { return !gana(x[1].de || x[1]).length; };
    var bloque = function (t, p, L) { return L.length ? '<div class="bloque"><h3>' + t + "</h3><p>" + p + "</p></div>" + L.map(function (x) { return rowHTML(x[0].s, x[1], x[0], subCat(x[1], x[0], label)); }).join("") : ""; };
    return h + bloque("Premios aún por entregar", "Ya se conocen los nominados, pero todavía no hay ganador. Toca esperar a la fecha de cada premio.", all.filter(falta)) +
      bloque("Premios ya entregados", "Quién ganó cada premio y quién estaba nominado.", all.filter(function (x) { return !falta(x); })) + "</div>";
  }
  function render(scroll) {
    var g = state.mode === "gala", list = g ? grupos() : [["", CATS.filter(function (c) { return A.some(function (a) { return a.c.some(function (x) { return x.k === c[0]; }); }); })]];
    var cur = g ? state.gala : state.cat;
    $("[data-chips]").innerHTML = list.map(function (l) { return (l[0] ? '<h4 class="grp">' + l[0] + "</h4>" : "") + l[1].map(function (x) { return '<button type="button" data-pick-id="' + x[0] + '" aria-pressed="' + (x[0] === cur) + '">' + esc(x[1]) + "</button>"; }).join(""); }).join("");
    $("[data-pick]").innerHTML = list.map(function (l) { var o = l[1].map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === cur ? " selected" : "") + ">" + esc(x[1]) + "</option>"; }).join(""); return l[0] ? '<optgroup label="' + l[0] + '">' + o + "</optgroup>" : o; }).join("");
    $("[data-pick-label]").textContent = g ? "Elige un premio" : "Elige una categoría";
    $$("[data-mode]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.mode === state.mode); });
    $("[data-panel]").innerHTML = g ? galaHTML(A.filter(function (a) { return a.id === cur; })[0]) : catHTML(cur);
    $$("[data-go]").forEach(function (b) { b.setAttribute("aria-current", g && b.dataset.go === cur); });
    if (scroll) scrollTo({ top: $("[data-panel]").getBoundingClientRect().top + scrollY - 70, behavior: calm ? "auto" : "smooth" });
  }
  function pick(id, scroll) { state[state.mode] = id; history.replaceState(null, "", "#" + state.mode + "-" + id); render(scroll); }
  function initExplorer() {
    var m = location.hash.match(/^#(gala|cat)-([a-z]+)$/), ok = m && (m[1] === "gala" ? A.some(function (a) { return a.id === m[2]; }) : CATS.some(function (c) { return c[0] === m[2]; }));
    if (ok) { state.mode = m[1]; state[m[1]] = m[2]; }
    render(ok);
    $("[data-pick]").addEventListener("change", function () { pick(this.value); });
    document.addEventListener("click", function (e) {
      var b;
      if ((b = e.target.closest("[data-mode]"))) { state.mode = b.dataset.mode; pick(state[state.mode]); }
      else if ((b = e.target.closest("[data-pick-id]"))) { var id = b.dataset.pickId; pick(id); var nb = $('[data-pick-id="' + id + '"]'); if (nb) nb.focus({ preventScroll: true }); }
      else if ((b = e.target.closest("[data-go]"))) { state.mode = "gala"; pick(b.dataset.go, true); }
      else if ((b = e.target.closest("[data-id]"))) openCard(b.dataset.t, b.dataset.id);
    });
  }

  /* ---- predicción de los Oscars ----
     Se calcula sola con los premios de datos.js: cada victoria y cada candidatura suma según la importancia del premio
     para los Oscars (el mismo orden PRIMERO y PESOCAT de la vista por categoría). Las quinielas de lib/prediccion.js dan
     el punto de partida y pesan menos cuantos más premios se entregan. Con los nominados de la Academia ya anunciados
     solo compiten ellos, y con los ganadores se muestra quién ganó. */
  var OSCAR = [["pelicula", "Mejor película", 10], ["direccion", "Mejor dirección", 5], ["actor", "Mejor actor", 5], ["actriz", "Mejor actriz", 5], ["actorsec", "Mejor actor de reparto", 5], ["actrizsec", "Mejor actriz de reparto", 5],
    ["guionor", "Mejor guion original", 5], ["guionad", "Mejor guion adaptado", 5], ["internacional", "Mejor película internacional", 5], ["fotografia", "Mejor fotografía", 5], ["montaje", "Mejor montaje", 5], ["arte", "Mejor diseño de producción", 5],
    ["musica", "Mejor banda sonora", 5], ["cancion", "Mejor canción", 5], ["vestuario", "Mejor vestuario", 5], ["maquillaje", "Mejor maquillaje y peluquería", 5], ["sonido", "Mejor sonido", 5], ["efectos", "Mejores efectos visuales", 5],
    ["animacion", "Mejor película de animación", 5], ["casting", "Mejor casting", 5], ["documental", "Mejor documental", 5], ["corto", "Mejor cortometraje de ficción", 5], ["cortoanim", "Mejor cortometraje de animación", 5], ["cortodoc", "Mejor cortometraje documental", 5]];
  var LISTAS = { top10: "pelicula", top5int: "internacional", top5doc: "documental" }; /* selecciones del año: cuentan como candidatura */
  var QUINIELA_GANA = 40, QUINIELA_NOMINA = 50; /* cuánto pesan las quinielas, en los mismos puntos que los premios */
  /* puntos de un premio: los decisivos de la categoría, de 16 a 7; después va bajando hasta casi nada en los nacionales */
  function puntos(a, k) {
    var i = (PRIMERO[k] || "oscars pga bafta globos cca").split(" ").indexOf(a.id), j = PESOCAT.indexOf(a.id);
    if (i > 0) return 16 * Math.pow(.85, i - 1);
    return j < 0 ? .1 : j < 18 ? 6 : 3.2 * Math.exp((18 - j) / 20);
  }
  function tituloPred(id) { return F[id] ? F[id].t : Q.titulos[id] || id; }
  function predecir(k, plazas) {
    var L = {}, pre = Q.preseleccion[k], interp = /^act/.test(k), total = 0, posible = 0;
    var osc = A.filter(function (a) { return a.id === "oscars"; })[0], real = osc && osc.c.filter(function (c) { return c.k === k; })[0];
    /* una candidatura por película; en interpretación, una por persona y película */
    var claves = function (e) { return !interp ? e[1] ? [e[1]] : [] : e[1] ? (e[3].length ? e[3] : [e[2]]).map(function (p) { return p + "|" + e[1]; }) : []; };
    var cand = function (id) { return L[id] || (L[id] = { id: id, g: 0, n: 0, qg: 0, qn: 0, w: 0, prem: [] }); };
    var vale = function (id) { return !pre || pre.indexOf(id) >= 0; };
    A.forEach(function (a) {
      if (a.id === "oscars") return;
      var mejor = {}, w = puntos(a, k), ganadas = 0, varias = false;
      a.c.forEach(function (x) {
        var c = LISTAS[x.k] === k ? x : parte(x, k, a); if (!c) return;
        if (gana(c).length) ganadas++;
        if (c.e.length > 1) varias = true;
        c.e.forEach(function (e) {
          claves(e).forEach(function (id) {
            /* persona del otro sexo en una candidatura conjunta de una categoría única */
            var per = c.de && interp && P[id.split("|")[0]];
            if (!vale(id) || per && per.g !== (REPARTE[c.de.k][k])) return;
            if (!mejor[id] || e[0] === 1) mejor[id] = { st: e[0], e: e };
          });
        });
      });
      var ids = Object.keys(mejor); if (!ids.length) return;
      posible += varias ? w : w * .4;
      ids.forEach(function (id) {
        var o = cand(id), m = mejor[id], g = m.st === 1 ? w * (ganadas > 1 ? .7 : 1) : w * .12;
        o.g += g; total += g; o.n += w;
        if (m.st === 1) o.prem.push(a);
        if (w > o.w && (m.e[2] || !o.e)) { o.w = w; o.e = m.e; }
      });
    });
    var sumaQ = 0;
    (Q.quinielas[k] || []).forEach(function (q) { var o = cand(q[0]); o.qg = q[1]; o.qn = q[2] / 100; sumaQ += q[1]; });
    if (real) {
      /* las fichas de los cortos pueden estrenarse con otro id: se reconocen por el título */
      var oficiales = {};
      real.e.forEach(function (e) {
        claves(e).forEach(function (id) {
          var o = L[id] || Object.keys(L).map(function (x) { return L[x]; }).filter(function (x) { return !interp && !F[x.id] && F[id] && norm(tituloPred(x.id)) === norm(F[id].o); })[0] || cand(id);
          o.id = id; o.e = e; o.oficial = e[0] === 1 ? 2 : 1; oficiales[id] = o;
        });
      });
      L = oficiales;
    }
    var T = Object.keys(L).map(function (id) { return L[id]; });
    T.forEach(function (o) {
      o.s = Math.max(1e-4, (QUINIELA_NOMINA * o.qn + posible * Math.min(1, o.n / (posible || 1))) / (QUINIELA_NOMINA + posible));
      o.v = Math.max(1e-5, (QUINIELA_GANA * o.qg / (sumaQ || 1) + o.g) / (QUINIELA_GANA + total));
    });
    /* % de nominación: se ajusta para que entre todos sumen las plazas que hay */
    var lo = 1e-5, hi = 10, pn = function (o, c) { return 1 / (1 + Math.pow(c / o.s, 3.5)); };
    for (var i = 0; i < 50; i++) { var c = Math.sqrt(lo * hi); if (T.reduce(function (s, o) { return s + pn(o, c); }, 0) > plazas) lo = c; else hi = c; }
    T.forEach(function (o) { o.pn = real ? 1 : pn(o, lo); });
    /* % de victoria: solo puede ganar quien esté nominado */
    var sv = 0;
    T.forEach(function (o) { o.pv = Math.pow(o.v, 1.3) * o.pn; sv += o.pv; });
    T.forEach(function (o) { o.pv = o.pv / sv; if (!o.e) o.e = [0, o.id.split("|").pop(), interp && P[o.id.split("|")[0]] ? P[o.id.split("|")[0]].n : "", interp ? [o.id.split("|")[0]] : []]; if (interp && o.e[3].length > 1) o.e = [0, o.e[1], P[o.id.split("|")[0]].n, [o.id.split("|")[0]]]; });
    T.sort(function (a, b) { return b.pn - a.pn || b.pv - a.pv; });
    var dentro = T.slice(0, real ? T.length : plazas);
    dentro.sort(function (a, b) { return (b.oficial === 2) - (a.oficial === 2) || b.pv - a.pv; });
    return { dentro: dentro, cerca: real ? [] : T.slice(plazas, plazas + 3), real: !!real, fin: dentro.some(function (o) { return o.oficial === 2; }) };
  }
  function pct(v) { v = Math.min(98, Math.round(v * 100)); return v < 1 ? "&lt;1&nbsp;%" : v + "&nbsp;%"; }
  function initPred() {
    var K = OSCAR.map(function (x) { return { k: x[0], n: x[1], r: predecir(x[0], x[2]) }; });
    var tarjeta = function (x, o, tag, sub) {
      var c = { k: x.k, n: x.n, p: /^(act|direccion)/.test(x.k) ? 1 : 0 }, e = [tag ? 1 : 0, o.e[1], o.e[2], o.e[3]], h;
      if (F[e[1]]) h = card(c, e, typeof tag === "string" ? tag : "");
      else h = '<div class="card' + (e[0] ? " win" : "") + '"><span class="pic"><span><span class="ph">' + esc(tituloPred(e[1])) + "</span></span></span>" + (typeof tag === "string" ? '<span class="tag">' + esc(tag) + "</span>" : "") + "<strong>" + esc(tituloPred(e[1])) + "</strong></div>";
      return h.replace(/<\/(button|div)>$/, sub + "</$1>");
    };
    var victoria = function (o) { return '<span class="prob"><b>' + pct(o.pv) + '</b> de ganar<i style="--v:' + (o.pv * 100).toFixed(1) + '%"></i></span>'; };
    var fin = K.every(function (x) { return x.r.fin; }), real = K.some(function (x) { return x.r.real; });
    $("[data-pred-sum]").textContent = fin ? "La Academia ya ha entregado sus premios." : (real ? "La Academia ya ha anunciado sus nominados. Este es el porcentaje de ganar que tiene cada uno" : "Quién estaría nominado y quién ganaría si los Oscars fueran hoy") + ", con los premios entregados hasta el " + fecha(TODAY, 1) + ".";
    $("[data-pred]").innerHTML = '<div class="rows porcat"><article class="row"><div><h4>' + (fin ? "Quién ha ganado" : "Quién ganaría hoy") + "</h4><p>" + (fin ? "Los ganadores de cada categoría" : "El favorito de cada categoría y sus opciones") + '</p></div><div class="cards">' +
      K.map(function (x) { return x.r.dentro.filter(function (o, i) { return x.r.fin ? o.oficial === 2 : !i; }).map(function (o) { return tarjeta(x, o, x.n, x.r.fin ? "" : victoria(o)); }).join(""); }).join("") + "</div></article>" +
      '<div class="bloque"><h3>Nominados por categoría</h3><p>' + (real ? "Los nominados de la Academia, con el favorito en primer lugar." : "Los nominados más probables, con el favorito en primer lugar. Debajo de cada uno, sus opciones de ganar y de conseguir la nominación.") + "</p></div>" +
      K.map(function (x) {
        return '<article class="row"><div><h4>' + esc(x.n) + "</h4><p>" + (x.r.real ? plural(x.r.dentro.length, "nominado", "nominados") : plural(x.r.dentro.length, "nominado probable", "nominados probables")) + "</p>" +
          (x.r.cerca.length ? '<p class="cerca">Se quedan cerca: ' + x.r.cerca.map(function (o) { return esc(/^act/.test(x.k) ? o.e[2] : tituloPred(o.e[1])) + " (" + pct(o.pn) + ")"; }).join(", ") + "</p>" : "") +
          '</div><div class="cards">' + x.r.dentro.map(function (o, i) { return tarjeta(x, o, x.r.fin ? o.oficial === 2 : !i, x.r.fin ? "" : victoria(o) + (x.r.real ? "" : '<span class="prob nom">' + pct(o.pn) + " de nominación</span>")); }).join("") + "</div></article>";
      }).join("") + "</div>";
  }

  /* ---- marcador ---- */
  function initBoards() {
    [["films", "f", ranking("f", 10)], ["people", "p", ranking("p", 10, function (x) { return x.act; })]].forEach(function (b) {
      var el = $('[data-board="' + b[0] + '"]'), max = b[2].length ? b[2][0][1] : 1;
      el.innerHTML = b[2].map(function (x) { return '<li><button type="button" data-t="' + b[1] + '" data-id="' + esc(x[0]) + '"><span class="th">' + pic(b[1], x[0]) + '</span><span><span class="nm">' + esc(name(b[1], x[0])) + '</span><span class="bar"><i style="--v:' + (x[1] / max * 100).toFixed(1) + '%"></i></span></span><span class="no">' + x[1] + "</span></button></li>"; }).join("");
      var box = el.parentNode;
      if ("IntersectionObserver" in window && box.getBoundingClientRect().top > innerHeight) {
        box.classList.add("is-wait");
        new IntersectionObserver(function (en, io) { if (en[0].isIntersecting) { box.classList.remove("is-wait"); io.disconnect(); } }, { threshold: .02 }).observe(box);
      }
    });
  }

  /* ---- fichas y buscador ---- */
  function openCard(t, id) {
    var x = idx[t][id], o = t === "f" ? F[id] : P[id]; if (!o) return;
    x = x || { w: [], n: [] };
    var li = function (r) { var other = t === "f" ? (r.c.p || !F[id] ? r.e[2] : "") : (r.e[1] ? F[r.e[1]].t : ""); return "<li>" + esc(r.c.n) + "<span>" + esc(r.a.s) + (other ? ", " + esc(other) : "") + "</span></li>"; };
    var pend = x.n.filter(function (r) { return !r.a.past; }), lost = x.n.filter(function (r) { return r.a.past; });
    var sec = function (h, a) { return a.length ? "<h4>" + h + "</h4><ul>" + a.map(li).join("") + "</ul>" : ""; };
    $("[data-sheet-body]").innerHTML = '<div class="prof"><div class="pic">' + pic(t, id) + "</div><div><h3>" + esc(name(t, id)) + "</h3>" + (t === "f" && o.o && o.o !== o.t ? '<p class="orig">' + esc(o.o) + "</p>" : "") +
      '<p class="tot">' + plural(x.w.length, "premio ganado", "premios ganados") + ", " + plural(pend.length, "candidatura abierta", "candidaturas abiertas") + '</p></div><div class="more" style="grid-column:1/-1">' + sec("Ha ganado", x.w) + sec("Opta a ganar", pend) + sec(t === "f" ? "También nominada o seleccionada" : "También entre los nominados", lost) + "</div></div>";
    var s = $("[data-search]"); if (s.open) s.close();
    var d = $("[data-sheet]"); if (!d.open) d.showModal(); d.scrollTop = 0;
  }
  function norm(s) { return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  function initDialogs() {
    var d = $("[data-search]"), q = $("#q"), res = $("[data-results]");
    var all = Object.keys(idx.f).map(function (id) { return ["f", id, norm(F[id].t + " " + (F[id].o || ""))]; }).concat(Object.keys(idx.p).map(function (id) { return ["p", id, norm(P[id].n)]; }));
    all.sort(function (a, b) { return wins(b[0], b[1]) - wins(a[0], a[1]); });
    function find() {
      var v = norm(q.value.trim());
      if (!v) { res.innerHTML = ""; return; }
      var r = all.filter(function (x) { return x[2].indexOf(v) >= 0; }).slice(0, 12);
      res.innerHTML = r.length ? r.map(function (x) { var i = idx[x[0]][x[1]]; return '<li><button type="button" data-t="' + x[0] + '" data-id="' + esc(x[1]) + '"><span class="th">' + pic(x[0], x[1]) + "</span><span><strong>" + esc(name(x[0], x[1])) + "</strong><small>" + plural(i.w.length, "premio", "premios") + " y " + plural(i.n.length, "candidatura", "candidaturas") + "</small></span></button></li>"; }).join("") : '<li class="none">No aparece en ninguna lista de esta temporada. Prueba con otro nombre.</li>';
    }
    $("[data-open-search]").onclick = function () { d.showModal(); q.value = ""; find(); q.focus(); };
    q.addEventListener("input", find);
    $$("dialog").forEach(function (x) { x.addEventListener("click", function (e) { if (e.target === x || e.target.closest("[data-close]")) x.close(); }); });
  }
  function initNav() { var n = $("[data-nav]"), f = function () { n.classList.toggle("is-solid", scrollY > 30); }; f(); addEventListener("scroll", f, { passive: true }); }

  safe(initNav, "nav"); safe(initCount, "count"); safe(initReel, "reel"); safe(initCal, "cal"); safe(initExplorer, "explorer"); safe(initBoards, "boards"); safe(initPred, "pred"); safe(initDialogs, "dialogs");
})();
