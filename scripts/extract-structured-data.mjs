// Builds src/content/structured-data.json from the page files, so the JSON-LD (breadcrumbs,
// services, FAQ) always matches what the pages show. Runs before every build (npm "prebuild").
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const appDir = join(root, "src", "app");
const outFile = join(root, "src", "content", "structured-data.json");

/** Every page.tsx under src/app. */
function pageFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return pageFiles(p);
    return name === "page.tsx" ? [p] : [];
  });
}

/** Text of all {"…"} string literals inside a JSX fragment, joined. */
function jsxText(fragment) {
  return [...fragment.matchAll(/\{("(?:[^"\\]|\\.)*")\}/g)]
    .map((m) => JSON.parse(m[1]))
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

const pages = {};
for (const file of pageFiles(appDir)) {
  const src = readFileSync(file, "utf8");
  const id = src.match(/pageMetadata\("([a-z-]+)"\)/)?.[1];
  if (!id) continue; // legal placeholders, not-found etc.

  const crumbs = [];
  const nav = src.match(/<nav className="crumbs"[^>]*>(.*?)<\/nav>/s)?.[1];
  if (nav) {
    for (const m of nav.matchAll(/<Link href="([^"]+)">\{("(?:[^"\\]|\\.)*")\}<\/Link>|<span className="cur">\{("(?:[^"\\]|\\.)*")\}<\/span>/g)) {
      if (m[1]) crumbs.push({ name: JSON.parse(m[2]), path: m[1] });
      else crumbs.push({ name: JSON.parse(m[3]), path: null });
    }
  }
  const ledeMatch = src.match(/<p className="lede">(.*?)<\/p>/s);
  const route = "/" + relative(appDir, file).split(sep).slice(0, -1).join("/");
  pages[id] = { route: route === "/" ? "/" : route, crumbs, lede: ledeMatch ? jsxText(ledeMatch[1]) : "" };
}

const faqSrc = readFileSync(join(appDir, "faq", "page.tsx"), "utf8");
const faq = [...faqSrc.matchAll(/<button type="button" aria-expanded="false">\{("(?:[^"\\]|\\.)*")\}.*?<div className="ans">(.*?)<\/div>/gs)].map(
  (m) => ({ q: JSON.parse(m[1]), a: jsxText(m[2]) }),
);

if (Object.keys(pages).length < 30 || faq.length < 10) {
  console.error(`structured data: expected 30 pages and 10 FAQs, found ${Object.keys(pages).length} and ${faq.length}`);
  process.exit(1);
}

writeFileSync(outFile, JSON.stringify({ pages, faq }, null, 2) + "\n");
console.log(`structured data: ${Object.keys(pages).length} pages, ${faq.length} FAQs`);
