// Vérifications des points [À VÉRIFIER] du dossier. APPELLE DE VRAIES API : rien ne part sans --live.
// Usage : node scripts/engine/verify.mjs <sirene|lba|lbb-token|lbb-page> [--live]
// Les réponses brutes vont dans .verifications/ (ignoré par git : elles peuvent contenir des données de personnes).
import { mkdirSync, writeFileSync } from "node:fs";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });
const [check, ...flags] = process.argv.slice(2);
const live = flags.includes("--live");
const env = (name) => {
  if (!process.env[name]) throw new Error(`${name} manque dans .env.local`);
  return process.env[name];
};
const save = (name, data) => {
  mkdirSync(".verifications", { recursive: true });
  writeFileSync(`.verifications/${name}.json`, JSON.stringify(data, null, 2));
};
const RATE_HEADERS = ["x-ratelimit-limit", "x-ratelimit-remaining", "x-ratelimit-reset", "retry-after"];

async function call(name, url, init = {}) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(45_000) });
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = text.slice(0, 500); }
  const headers = Object.fromEntries(RATE_HEADERS.map((h) => [h, res.headers.get(h)]).filter(([, v]) => v !== null));
  if (name) save(name, { status: res.status, headers, body });
  return { status: res.status, headers, body };
}

async function lbbToken() {
  const res = await call(null, "https://entreprise.francetravail.fr/connexion/oauth2/access_token?realm=%2Fpartenaire", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: env("LBB_CLIENT_ID"), client_secret: env("LBB_CLIENT_SECRET"), scope: "api_labonneboitev2 search office" }),
  });
  // Le jeton n'est ni affiché ni enregistré.
  console.log("jeton OAuth :", res.status, res.body.access_token ? "obtenu" : JSON.stringify(res.body), "expires_in =", res.body.expires_in, "scope =", res.body.scope);
  return res.body.access_token;
}

const lbbSearch = (token, page) =>
  call(`lbb-page-${page}`, `https://api.francetravail.io/partenaire/labonneboite/v2/recherche?${new URLSearchParams({
    rome: "M1705", latitude: "48.86", longitude: "2.35", distance: "100", page: String(page), page_size: "100", sort_by: "hiring_potential", sort_direction: "desc",
  })}`, { headers: { Authorization: `Bearer ${token}` } });

const checks = {
  async sirene() {
    const query = async (name, q, nombre = 1) => {
      const r = await call(name, "https://api.insee.fr/api-sirene/3.11/siret", {
        method: "POST",
        headers: { "X-INSEE-Api-Key-Integration": env("SIRENE_API_KEY"), "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ q, nombre: String(nombre) }),
      });
      console.log(name.padEnd(22), r.status, "total =", r.body?.header?.total, r.headers);
      return r;
    };
    const base = "periode(etatAdministratifEtablissement:A) AND activitePrincipaleNAF25Etablissement:62.10Y";
    await query("sirene-commune", `${base} AND codeCommuneEtablissement:21231`);
    await query("sirene-joker", `${base} AND codeCommuneEtablissement:21*`);
    await query("sirene-sans-ei", `${base} AND codeCommuneEtablissement:21* AND -categorieJuridiqueUniteLegale:1000`, 5);
    const only = await query("sirene-ei", `${base} AND codeCommuneEtablissement:21* AND categorieJuridiqueUniteLegale:1000`, 1);
    console.log("Attendu : joker ≥ commune ; sans-ei + ei = joker. EI trouvés :", only.body?.header?.total);
    await query("sirene-apres-bascule", "periode(etatAdministratifEtablissement:A AND activitePrincipaleEtablissement:62.10Y) AND codeCommuneEtablissement:21*");
    const sample = (await query("sirene-echantillon", `${base} AND codeCommuneEtablissement:21* AND -categorieJuridiqueUniteLegale:1000`, 2)).body?.etablissements ?? [];
    if (sample.length === 2) await query("sirene-lot-or", sample.map((e) => `siret:${e.siret}`).join(" OR "), 10);
  },
  // Dépasse volontairement la limite de 60/min (70 appels au plus) sur TA clé, puis s'arrête au premier refus.
  async lba() {
    const url = "https://api.apprentissage.beta.gouv.fr/api/job/v1/search?latitude=47.32&longitude=5.04&radius=1&romes=M1705";
    for (let i = 1; i <= 70; i++) {
      const r = await call(i === 1 ? "lba-premier" : null, url, { headers: { Authorization: `Bearer ${env("LBA_API_TOKEN")}` } });
      if (i === 1) console.log("premier appel :", r.status, r.headers);
      if (r.status !== 200) {
        save("lba-depassement", r);
        return console.log(`refus à l'appel ${i} : code ${r.status}`, r.headers);
      }
    }
    console.log("Aucun refus en 70 appels.");
  },
  "lbb-token": lbbToken,
  async "lbb-page"() {
    const token = await lbbToken();
    const first = await lbbSearch(token, 1);
    console.log("page 1 :", first.status, "hits =", first.body?.hits, "clés =", Object.keys(first.body ?? {}));
    await new Promise((r) => setTimeout(r, 1000));
    const far = await lbbSearch(token, 101);
    console.log("page 101 :", far.status, Array.isArray(far.body?.items) ? `${far.body.items.length} résultats` : JSON.stringify(far.body).slice(0, 300));
  },
};

if (!checks[check]) console.log(`Vérifications disponibles : ${Object.keys(checks).join(", ")}`);
else if (!live) console.log(`« ${check} » appellerait une vraie API. Relance avec --live pour l'exécuter.`);
else await checks[check]();
