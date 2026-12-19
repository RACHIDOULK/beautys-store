import fs from "node:fs";
import path from "node:path";

const BRANDS = [
  { name: "ANNAFIX", domain: "annafix.com" },
  { name: "Avène", domain: "eau-thermale-avene.com" },
  { name: "Balea", domain: "dm.de" },
  { name: "Bioderma", domain: "bioderma.com" },
  { name: "Biokera", domain: "salerm.com" },
  { name: "Bionuva", domain: "bionuva.com" },
  { name: "Camomilla", domain: "camomillablu.it" },
  { name: "Catrice", domain: "catrice.eu" },
  { name: "Caudalie", domain: "caudalie.com" },
  { name: "Centaurea", domain: "centaurea.fr" },
  { name: "CeraVe", domain: "cerave.com" },
  { name: "Cetaphil", domain: "cetaphil.com" },
  { name: "Complemax", domain: "complemax.com" },
  { name: "Curaprox", domain: "curaprox.com" },
  { name: "Curasept", domain: "curasept.it" },
  { name: "Dermagor", domain: "dermagor.com" },
  { name: "Dermalift", domain: "dermalift.com" },
  { name: "Dodie", domain: "dodie.com" },
  { name: "Dove", domain: "dove.com" },
  { name: "Ducray", domain: "ducray.com" },
  { name: "Eclin", domain: "eclin.com" },
  { name: "Ecrinal", domain: "asepta.com" },
  { name: "Elgydium", domain: "elgydium.com" },
  { name: "Essence", domain: "essence.eu" },
  { name: "Eucerin", domain: "eucerin.com" },
  { name: "Filorga", domain: "filorga.com" },
  { name: "KIN", domain: "kin.es" },
  { name: "Flormar", domain: "flormar.com" },
  { name: "Golden Rose", domain: "goldenrose.com.tr" },
  { name: "GUM", domain: "sunstargum.com" },
  { name: "Heliocare", domain: "heliocare.com" },
  { name: "Hérome", domain: "herome.com" },
  { name: "ISDIN", domain: "isdin.com" },
  { name: "Isispharma", domain: "isispharma.com" },
  { name: "Johnson's", domain: "johnsonsbaby.com" },
  { name: "Klorane", domain: "klorane.com" },
  { name: "La Roche-Posay", domain: "laroche-posay.com" },
  { name: "Lierac", domain: "lierac.com" },
  { name: "Manix", domain: "manix.fr" },
  { name: "Miradent", domain: "miradent.com" },
  { name: "Mustela", domain: "mustela.com" },
  { name: "Naturalia", domain: "naturalia.fr" },
  { name: "Neutrogena", domain: "neutrogena.com" },
  { name: "Nuhanciam", domain: "nuhanciam.com" },
  { name: "Nuxe", domain: "nuxe.com" },
  { name: "Phyto", domain: "phyto.com" },
  { name: "Revox", domain: "revoxb77.com" },
  { name: "Rexona", domain: "rexona.com" },
  { name: "Rogé Cavaillès", domain: "rogecavailles.com" },
  { name: "Sensilis", domain: "sensilis.com" },
  { name: "SVR", domain: "svr.com" },
  { name: "The Ordinary", domain: "theordinary.com" },
  { name: "Topface", domain: "topface.com" },
  { name: "Uriage", domain: "uriage.com" },
  { name: "Vichy", domain: "vichy.com" },
  { name: "Vita Nature", domain: "vitanature.com" },
  { name: "Vitis", domain: "dentaid.com" },
  { name: "Yves Rocher", domain: "yves-rocher.com" },
  { name: "Ziaja", domain: "ziaja.com" },
  { name: "Beautys Morocco", domain: "beautys.ma" },
];

const PREFERRED_LOGOS = {
  cerave:
    "https://www.cerave.com/-/media/project/loreal/brand-sites/cerave/shared/baseline/cerave-logo-top.svg?rev=-1&w=0&hash=41C378B722C95406A0BEFDC141405349",
  "beautys-morocco": "https://beautys.ma/logo.png",
};

const OUTPUT_DIR = path.join(process.cwd(), "public", "brands");
const TIMEOUT_MS = 8000;
const USER_AGENT = "Mozilla/5.0 (compatible; BeautysOfficialLogoFetcher/1.0)";

fs.mkdirSync(OUTPUT_DIR, { recursive: true });

function toSlug(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getAttribute(tag, attribute) {
  const match = tag.match(new RegExp(`\\b${attribute}\\s*=\\s*(["'])(.*?)\\1`, "i"));
  return match?.[2]?.replaceAll("&amp;", "&") ?? null;
}

function isOfficialHost(hostname, domain) {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

function getImageExtension(contentType, url, buffer) {
  const type = contentType.toLowerCase().split(";")[0].trim();
  if (type === "image/svg+xml" || buffer.toString("utf8", 0, 256).includes("<svg")) return ".svg";
  if (type === "image/png" || buffer.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return ".png";
  if (type === "image/jpeg" || type === "image/jpg" || buffer[0] === 0xff && buffer[1] === 0xd8) return ".jpg";
  if (type === "image/webp" || buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") return ".webp";
  if (type.includes("icon") || /\.ico(?:$|\?)/i.test(url)) return ".ico";
  return null;
}

async function fetchWithTimeout(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": USER_AGENT, Accept: "text/html,image/svg+xml,image/png,image/jpeg,image/webp,image/x-icon,*/*;q=0.5" },
      redirect: "follow",
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchLogo(url, domain) {
  let parsedUrl;
  try {
    parsedUrl = new URL(url);
  } catch {
    return null;
  }
  if (parsedUrl.protocol !== "https:" || !isOfficialHost(parsedUrl.hostname, domain)) return null;

  try {
    const response = await fetchWithTimeout(parsedUrl.href);
    if (!response.ok) return null;
    const finalUrl = response.url || parsedUrl.href;
    if (!isOfficialHost(new URL(finalUrl).hostname, domain)) return null;
    const contentType = response.headers.get("content-type") ?? "";
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length < 100 || buffer.length > 5_000_000) return null;
    const extension = getImageExtension(contentType, response.url || parsedUrl.href, buffer);
    if (!extension) return null;
    return { buffer, extension, sourceUrl: finalUrl };
  } catch {
    return null;
  }
}

async function findOfficialLogo(brand) {
  const slug = toSlug(brand.name);
  const preferred = PREFERRED_LOGOS[slug];
  const preferredResult = preferred ? await fetchLogo(preferred, brand.domain) : null;
  if (preferredResult) return preferredResult;

  let homepage;
  try {
    homepage = await fetchWithTimeout(`https://${brand.domain}/`);
    if (!homepage.ok || !(homepage.headers.get("content-type") ?? "").includes("text/html")) return null;
  } catch {
    return null;
  }

  const html = await homepage.text();
  const baseUrl = homepage.url || `https://${brand.domain}/`;
  const candidates = [];

  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    const href = getAttribute(tag, "href");
    if (!href) continue;
    const rel = getAttribute(tag, "rel") ?? "";
    const hint = `${rel} ${tag}`.toLowerCase();
    if (/icon|logo|apple-touch/.test(hint)) candidates.push(href);
  }

  for (const tag of html.match(/<img\b[^>]*>/gi) ?? []) {
    const hint = `${getAttribute(tag, "alt") ?? ""} ${getAttribute(tag, "class") ?? ""} ${getAttribute(tag, "id") ?? ""}`.toLowerCase();
    if (!/logo|brand/.test(hint)) continue;
    const src = getAttribute(tag, "src") ?? getAttribute(tag, "data-src") ?? getAttribute(tag, "data-lazy-src");
    if (src) candidates.unshift(src);
  }

  candidates.push("/favicon.ico");
  const seen = new Set();
  for (const candidate of candidates) {
    try {
      const absoluteUrl = new URL(candidate, baseUrl);
      if (!isOfficialHost(absoluteUrl.hostname, brand.domain) || seen.has(absoluteUrl.href)) continue;
      seen.add(absoluteUrl.href);
      const result = await fetchLogo(absoluteUrl.href, brand.domain);
      if (result) return result;
    } catch {
      // Skip malformed or non-URL icon references.
    }
  }
  return null;
}

async function run() {
  const manifest = [];
  let downloaded = 0;
  let unavailable = 0;
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < BRANDS.length) {
      const brand = BRANDS[nextIndex++];
      const slug = toSlug(brand.name);
      const result = await findOfficialLogo(brand);
      let logoUrl = null;
      let sourceUrl = null;

      if (result) {
        const filename = `${slug}${result.extension}`;
        fs.writeFileSync(path.join(OUTPUT_DIR, filename), result.buffer);
        logoUrl = `/brands/${filename}`;
        sourceUrl = result.sourceUrl;
        downloaded += 1;
        console.log(`Downloaded ${brand.name} from ${new URL(sourceUrl).hostname}`);
      } else {
        unavailable += 1;
        console.log(`No official logo found for ${brand.name}; the site will show its name.`);
      }

      manifest.push({ name: brand.name, slug, domain: brand.domain, logoUrl, sourceUrl });
    }
  }

  await Promise.all(Array.from({ length: 5 }, () => worker()));
  manifest.sort((a, b) => a.name.localeCompare(b.name));

  const manifestPath = path.join(OUTPUT_DIR, "manifest.json");
  if (fs.existsSync(manifestPath)) {
    try {
      const previousManifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      const currentLogos = new Map(manifest.map((brand) => [brand.slug, brand.logoUrl]));
      for (const previousBrand of previousManifest) {
        if (!previousBrand.logoUrl || currentLogos.get(previousBrand.slug) === previousBrand.logoUrl) continue;
        const filename = path.basename(previousBrand.logoUrl);
        const filePath = path.join(OUTPUT_DIR, filename);
        if (filename && path.dirname(filePath) === OUTPUT_DIR) fs.rmSync(filePath, { force: true });
      }
    } catch (error) {
      console.warn("Could not clean old generated logo files:", error.message);
    }
  }

  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`Done: ${downloaded} official logos downloaded; ${unavailable} brands use text fallback.`);
}

run().catch((error) => {
  console.error("Could not fetch official brand logos:", error);
  process.exitCode = 1;
});
