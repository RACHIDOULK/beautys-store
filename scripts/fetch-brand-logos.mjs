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

const PROVIDED_LOGOS = {
  annafix: "https://parachezvous.ma/wp-content/uploads/2026/10/ANNAFIX-Maroc-prix.png",
  bionuva: "https://bionuva.ma/cdn/shop/files/BIO_cbfaaf59-4ee5-43d2-b536-00cdd6400e1c.png?v=1770816569&width=90",
  catrice: "https://melbournedrugs.com/wp-content/uploads/2022/08/Home_Client_Logo_1_Catrice.png",
  centaurea: "https://centaurea.ma/assets/navbar-logo.png",
  curasept: "https://curasept.com/wp-content/uploads/2023/03/curasept_25-years-header_logo_md.png.webp",
  dermagor: "https://www.cosmetiquemedicale.ma/wp-content/uploads/2021/05/dermagor-logo.png",
  dermalift: "https://dermalift.ma/wp-content/uploads/2023/12/logo.png",
  dodie: "https://www.biostime-nosmarques.com/cdn/shop/files/Dodielogo.svg?v=1726842963&width=134",
  dove: "https://assets.unileversolutions.com/v1/116206019.png?im=AspectCrop=(252,60)&resize=(252,60)",
  eclin: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQj-f-qDgBNDV5y6J40RGvkojDqdIDRm0cvzk7AJWUHVvkJIG0NHS5Ivuw&s=10",
  elgydium: "https://media-pierre-fabre.wedia-group.com/api/wedia/dam/transform/jbcyk9ugcxa5mxhecuc9oudsih/oc_logo_-elgydium?t=crop&width=1.000&height=1.000",
  essence: "https://m.media-amazon.com/images/S/stores-image-uploads-eu-prod/4/AmazonStores/AE08WJ6YKNBMC/2157faa3269149c159218c13f96f7635.w4961.h2126.png",
  "golden-rose": "https://shop.goldenrose.com.tr/Data/EditorFiles/goldenrose/Website-Logo/logo.png",
  "johnson-s": "https://images.ctfassets.net/j62l7jj24jl8/6mSk9sPw99RvlHZM1ChQc2/29c4f9eac114de1d358764a219f444f8/johnsons_baby_logo.svg",
  kin: "https://www.kin.es/wp-content/themes/kin/imagenes/home2022/logo.png",
  manix: "https://www.manixshop.fr/cdn/shop/files/Logo_Manix_Header.png?v=1746786617&width=200",
  miradent: "https://www.miradent.de/wp-content/uploads/miradent-Logo-RGB.jpg",
  neutrogena: "https://images.ctfassets.net/3zfcttr0ztpr/7ygOmoGLu1IYoOxydBhL5O/1482710dc69a2b8bbd0b0452c63f4d49/ba82c4ab-4216-4bcd-a420-b274012e3a18_079f01a4-a34f-4b4b-9720-9b92fbb24523_Prev__1_.jpg",
  rexona: "https://upload.wikimedia.org/wikipedia/commons/a/ab/Rexona_logo_2018.svg?utm_source=fr.wikipedia.org&utm_campaign=index&utm_content=original",
  "roge-cavailles": "https://www.xn--cavaills-70a.fr/wp-content/themes/rc-theme-2022/assets/dist/images/logo-rogecavailles.png",
  sensilis: "https://sensilis.ma/logo-coming-soon.png",
  svr: "https://ma.svr.com/cdn/shop/files/logo-SVR.png?crop=center&height=103&v=1613537993&width=200",
  topface: "https://topfaceofficial.com/cdn/shop/files/website-logo-black.png?height=70&v=1745481514",
  "yves-rocher": "https://www.yves-rocher.ma/img/logo.svg",
  flormar: "https://www.flormar.com/wp-content/uploads/2023/08/flormarlogo32x32.png",
};

const PDF_LOGOS = {
  balea: "https://editorial-content.dm-static.com/image/upload/fl_sanitize/content/rootpage-dm-shop-de-de/resource/blob/79186/9acc83e465d8632f82fb422a03293840/footer-dm-logo-mit-claim-bild-data.svg",
  camomilla: "https://cdn-img.parapharmacie-et-medicament.com/client/840002/media/files/Bandeau-02-2026-CAMOMILLABLU-430-113310_2_1770219921.jpg.webp",
  catrice: "https://1000logos.net/wp-content/uploads/2020/09/Catrice-Logo.png",
  caudalie: "https://upload.wikimedia.org/wikipedia/commons/7/79/LOGO_CAUDALIE_PRUNE.png?utm_source=fr.wikipedia.org&utm_campaign=index&utm_content=original",
  centaurea: "https://centaurea.ma/assets/navbar-logo.png",
  cetaphil: "https://www.cetaphil.fr/on/demandware.static/-/Sites-Galderma-FR-Library/default/dwb6175af5/footer/cetaphil_logo_without_strapline.svg",
  eclin: "https://novapara.ma/cdn/shop/collections/171a29ea90052c772d3840ee4ec33c34.png?v=1758783181",
  essence: "https://gopinkish.com/wp-content/uploads/2023/04/pngwing.com-10.png",
  eucerin: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRRgIdQF8N4uYyAzIricXsu3Bb9llthIyB5dsybKfTL3A&s=10",
  filorga: "https://us.filorga.com/cdn/shop/files/Filorga_Logo-1200x628.jpg?v=1744407783&width=1200",
  flormar: "https://upload.wikimedia.org/wikipedia/commons/8/84/Logo_Flormar_.png?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=original",
  heliocare: "https://www.remedimedispa.co.uk/images/remedy/Heliocare%20360%20Logo%20Full%20Colour.png",
  isdin: "https://www.isdin.com/assets/img/logo_isdin.png?v=1498480878",
  isispharma: "https://lamaisonpara.ma/cdn/shop/collections/logo_isispharma.webp?v=1778357042&width=720",
  "la-roche-posay": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/47/La_Roche-Posay_%28brand%29.svg/1280px-La_Roche-Posay_%28brand%29.svg.png?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail",
  lierac: "https://fr.lierac.com/_nuxt/logo.DMo8HWNx.svg",
  mustela: "https://thumb.wikimedia.org/wikipedia/fr/thumb/f/f4/Mustela.svg/3840px-Mustela.svg.png?utm_source=fr.wikipedia.org&utm_campaign=index&utm_content=thumbnail",
  phyto: "https://fr.phyto.com/_nuxt/logo.DBjO9ez_.svg",
  revox: "https://revoxb77.ma/wp-content/uploads/2023/03/58362225-E429-54B5-8C64D63976D1AA71-1024x712.png",
  vichy: "https://www.vichy.ca/dw/image/v2/AATL_PRD/on/demandware.static/-/Sites-vichy-ca-Library/default/dwccdc31c3/images/logo.png",
  ziaja: "https://en.ziaja.com/images/theme/logo-oliwka.svg?v0p2R2ENe",
};

const LATEST_PDF_LOGOS = {
  essence: "https://gopinkish.com/wp-content/uploads/2023/04/pngwing.com-10.png",
  eucerin: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRRgIdQF8N4uYyAzIricXsu3Bb9llthIyB5dsybKfTL3A&s=10",
  filorga: "https://us.filorga.com/cdn/shop/files/Filorga_Logo-1200x628.jpg?v=1744407783&width=1200",
  flormar: "https://upload.wikimedia.org/wikipedia/commons/8/84/Logo_Flormar_.png?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=original",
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

async function fetchProvidedLogo(url) {
  let parsedUrl;
  try {
    parsedUrl = new URL(url);
  } catch {
    return null;
  }
  if (parsedUrl.protocol !== "https:") return null;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetchWithTimeout(parsedUrl.href);
      if (!response.ok) continue;
      const contentType = response.headers.get("content-type") ?? "";
      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length < 100 || buffer.length > 5_000_000) continue;
      const extension = getImageExtension(contentType, response.url || parsedUrl.href, buffer);
      if (!extension) continue;
      return { buffer, extension, sourceUrl: response.url || parsedUrl.href, provided: true };
    } catch {
      // Retry provided URLs that temporarily fail or throttle requests.
    }
    await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
  }
  return null;
}

async function findOfficialLogo(brand) {
  const slug = toSlug(brand.name);
  const provided = LATEST_PDF_LOGOS[slug] ?? PDF_LOGOS[slug] ?? PROVIDED_LOGOS[slug];
  const providedResult = provided ? await fetchProvidedLogo(provided) : null;
  if (providedResult) return providedResult;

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
  let manifest = [];
  const pdfOnly = process.argv.includes("--pdf-only");
  const targetBrands = pdfOnly
    ? BRANDS.filter((brand) => LATEST_PDF_LOGOS[toSlug(brand.name)])
    : BRANDS;
  let downloaded = 0;
  let unavailable = 0;
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < targetBrands.length) {
      const brand = targetBrands[nextIndex++];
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

  for (const entry of manifest.filter((brand) => !brand.logoUrl && (LATEST_PDF_LOGOS[brand.slug] || PDF_LOGOS[brand.slug] || PROVIDED_LOGOS[brand.slug]))) {
    const retry = await fetchProvidedLogo(LATEST_PDF_LOGOS[entry.slug] ?? PDF_LOGOS[entry.slug] ?? PROVIDED_LOGOS[entry.slug]);
    if (!retry) continue;
    const filename = `${entry.slug}${retry.extension}`;
    fs.writeFileSync(path.join(OUTPUT_DIR, filename), retry.buffer);
    entry.logoUrl = `/brands/${filename}`;
    entry.sourceUrl = retry.sourceUrl;
    downloaded += 1;
    unavailable -= 1;
    console.log(`Downloaded ${entry.name} from its provided image link on retry`);
  }

  const manifestPath = path.join(OUTPUT_DIR, "manifest.json");
  if (pdfOnly && fs.existsSync(manifestPath)) {
    const previousManifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    const merged = new Map(previousManifest.map((brand) => [brand.slug, brand]));
    for (const brand of manifest) merged.set(brand.slug, brand);
    manifest = [...merged.values()];
  }

  manifest.sort((a, b) => a.name.localeCompare(b.name));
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
