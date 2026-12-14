import data from "@/content/structured-data.json";
import { SITE_NAME, SITE_URL } from "@/lib/site";

/**
 * Per-page JSON-LD (SRS FR-SEO-03): BreadcrumbList on inner pages, Service on the 19 detail
 * pages and FAQPage on /faq. The Organization block lives in the root layout.
 * Source: src/content/structured-data.json, regenerated from the pages before every build
 * by scripts/extract-structured-data.mjs.
 */
type Crumb = { name: string; path: string | null };
type PageData = { route: string; crumbs: Crumb[]; lede: string };

const PAGES = data.pages as Record<string, PageData>;
const abs = (path: string) => `${SITE_URL}${path === "/" ? "" : path}`;

function isDetail(id: string): boolean {
  return /^(svc|sol)-/.test(id) || (id.startsWith("ai-") && id !== "ai-services");
}

function schemasFor(id: string): object[] {
  const page = PAGES[id];
  if (!page) return [];
  const out: object[] = [];

  if (page.crumbs.length > 1) {
    out.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: page.crumbs.map((c, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: c.name,
        item: abs(c.path ?? page.route),
      })),
    });
  }

  if (isDetail(id)) {
    const name = page.crumbs.at(-1)?.name ?? "";
    const isAi = id.startsWith("ai-");
    out.push({
      "@context": "https://schema.org",
      "@type": "Service",
      name,
      description: page.lede,
      url: abs(page.route),
      serviceType: isAi ? "Healthcare AI systems" : "Medical billing and revenue cycle management",
      provider: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
      ...(isAi ? {} : { areaServed: { "@type": "Country", name: "United States" } }),
    });
  }

  if (id === "faq") {
    out.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: data.faq.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    });
  }
  return out;
}

export default function PageSchema({ id }: { id: string }) {
  return (
    <>
      {schemasFor(id).map((schema, i) => (
        <script
          key={i}
          type="application/ld+json"
          // "<" is escaped so page text can never close the script tag.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
        />
      ))}
    </>
  );
}
