// Uso (desde la raíz del repositorio):
//   node actualizador/actualizar.mjs pendientes | ver <gala> | buscar <texto> | probar <cambios.json> | aplicar <cambios.json>
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as M from "./motor.mjs";

const web = join(dirname(fileURLToPath(import.meta.url)), "..");
const lee = f => readFileSync(join(web, f), "utf8");
const [accion, ...resto] = process.argv.slice(2), arg = resto.join(" ");
const ahora = new Date().toLocaleString("sv-SE", { timeZone: "Europe/Madrid" }); // AAAA-MM-DD hh:mm:ss
const hoy = ahora.slice(0, 10);

try {
  const D = M.leer(lee("lib/datos.js"));
  if (accion === "pendientes") console.log(M.pendientes(D, hoy).join("\n"));
  else if (accion === "ver") console.log(M.ver(D, arg).join("\n"));
  else if (accion === "buscar") console.log(M.buscar(D, arg).join("\n") || "Sin resultados");
  else if (accion === "probar" || accion === "aplicar") {
    const X = JSON.parse(readFileSync(arg, "utf8").replace(/^\uFEFF/, ""));
    console.log(M.aplicar(D, X, lee("main.js"), hoy).join("\n"));
    if (accion === "probar") console.log("VALIDO (no se ha guardado nada)");
    else {
      const sello = ahora.replace(/[-:]/g, "").replace(" ", "-");
      const paginas = ["index.html", "creditos.html"].map(f => [f, M.paginas(lee(f), hoy, sello)]);
      writeFileSync(join(web, "lib/datos.js"), M.escribir(D));
      for (const [f, h] of paginas) writeFileSync(join(web, f), h);
      console.log("GUARDADO");
    }
  } else throw new Error("Accion: pendientes, ver, buscar, probar o aplicar");
} catch (e) { console.error("ERROR: " + e.message); process.exit(1); }
