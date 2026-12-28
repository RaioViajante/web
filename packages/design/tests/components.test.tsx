import { readFileSync, readdirSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  ActionButton,
  Callout,
  CodeBlock,
  highlightBlock,
  IndexHeader,
  LabBench,
  LegalPage,
  NotFoundPage,
  Pager,
  RelatedRows,
  Section,
  Shell,
  StateMark,
} from "../components";

const css = ["tokens", "base", "blocks", "typed"]
  .map((name) =>
    readFileSync(new URL(`../styles/${name}.css`, import.meta.url), "utf8"),
  )
  .join("\n");

function classesIn(html: string) {
  return new Set(
    [...html.matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1].split(/\s+/)),
  );
}

const pages = [
  { label: "posts", href: "/" },
  { label: "archive", href: "/archive" },
];

describe("Shell", () => {
  const html = renderToStaticMarkup(
    <Shell
      locale="en"
      site="dump"
      pages={pages}
      currentPage="/archive"
      toc={[{ label: "Code", href: "#code", number: "01." }]}
      experiments={[
        { label: "filename classifier", href: "/001", number: "001" },
      ]}
    >
      <p>content</p>
    </Shell>,
  );

  it("numbers PAGES, marks the current page and keeps the order", () => {
    expect(html).toContain(
      '<span class="rv-nav__num">00.</span><span>posts</span>',
    );
    expect(html).toMatch(
      /aria-current="page"[^>]*><span class="rv-nav__num">01\./,
    );
    expect(html.indexOf("PAGES")).toBeLessThan(html.indexOf("ON THIS PAGE"));
    expect(html.indexOf("ON THIS PAGE")).toBeLessThan(
      html.indexOf("EXPERIMENTS"),
    );
  });

  it("marks the section of a page that has no item of its own, not as the page", () => {
    const nested = renderToStaticMarkup(
      <Shell
        locale="en"
        site="root"
        pages={pages}
        currentPage="/archive/all"
        currentSection="/archive"
      >
        <p>content</p>
      </Shell>,
    );
    expect(nested).toMatch(
      /aria-current="true"[^>]*><span class="rv-nav__num">01\./,
    );
    expect(nested).not.toContain('aria-current="page"');
    expect(css).toMatch(/\.rv-nav a\[aria-current="true"\]/);
  });

  it("puts the sound toggle first, centered over the content column, then content, then the footer", () => {
    expect(html.indexOf("rv-sound")).toBeLessThan(html.indexOf("rv-sidebar"));
    const column = html.slice(html.indexOf('class="rv-column"'));
    expect(column.indexOf("content")).toBeLessThan(column.indexOf("rv-footer"));
    expect(html).not.toMatch(/SITES/);
  });

  it("renders the sites, email, CNPJ and this site's legal pages", () => {
    expect(html).toContain('href="https://raioviajante.com"');
    expect(html).toContain('href="https://dump.raioviajante.com"');
    expect(html).toContain('href="https://roll.raioviajante.com"');
    // No site is marked as current in the footer, on any site.
    expect(
      html.slice(html.indexOf('aria-label="RaioViajante sites"')),
    ).not.toMatch(/aria-current[^>]*>dump/);
    expect(html).toContain("mail@raioviajante.com");
    expect(html).toContain("CNPJ: 53.021.377/0001-93");
    expect(html).toContain('href="/terms"');
    expect(html).toContain('href="/privacy"');
  });

  it("places the search slot last inside PAGES", () => {
    const withSearch = renderToStaticMarkup(
      <Shell
        locale="en"
        site="lab"
        pages={pages}
        pagesExtra={
          <a className="rv-search" href="/search">
            search
          </a>
        }
      >
        x
      </Shell>,
    );
    const pagesNav = withSearch.slice(
      withSearch.indexOf('aria-label="pages"'),
      withSearch.indexOf("</nav>", withSearch.indexOf('aria-label="pages"')),
    );
    expect(pagesNav.lastIndexOf("rv-search")).toBeGreaterThan(
      pagesNav.lastIndexOf("archive"),
    );
  });

  it("puts ON THIS PAGE behind a closed native disclosure, and only that group", () => {
    const toc = html.slice(
      html.indexOf('aria-label="on this page"'),
      html.indexOf('aria-label="experiments"'),
    );
    expect(toc).toMatch(/<details class="rv-nav__details">\s*<summary/);
    expect(toc).not.toMatch(/<details[^>]* open/);
    expect(toc).toMatch(
      /<summary[^>]*>ON THIS PAGE <span aria-hidden="true">·<\/span> 1<\/summary>/,
    );
    expect(toc.indexOf("</summary>")).toBeLessThan(toc.indexOf('href="#code"'));
    expect(html.match(/<details class="rv-nav__details"/g)).toHaveLength(1);
    const withoutToc = renderToStaticMarkup(
      <Shell locale="en" site="root" pages={pages}>
        x
      </Shell>,
    );
    expect(withoutToc).not.toMatch(/rv-nav__details|ON THIS PAGE/);
  });
});

describe("page parts", () => {
  it("index header uses the shared avatar with explicit dimensions", () => {
    const html = renderToStaticMarkup(
      <IndexHeader name="dump" line="a memory dump" />,
    );
    expect(html).toContain('width="112" height="112"');
    expect(html).toContain("rv-header--index");
  });

  it("related rows point at the other sites", () => {
    const html = renderToStaticMarkup(
      <RelatedRows
        items={[
          {
            title: "Sweep",
            site: "docs",
            href: "https://docs.raioviajante.com/sweep",
          },
        ]}
      />,
    );
    expect(html).toContain("docs ↗");
  });

  it("pager shows caps label above title", () => {
    const html = renderToStaticMarkup(
      <Pager
        locale="en"
        prev={{ label: "PREVIOUS", title: "A", href: "/a" }}
        next={{ label: "NEXT", title: "B", href: "/b" }}
      />,
    );
    expect(html.indexOf("PREVIOUS")).toBeLessThan(html.indexOf(">A<"));
  });
});

describe("blocks", () => {
  it("renders a highlighted code block", async () => {
    const model = await highlightBlock({
      code: "def f():\n  pass",
      lang: "python",
      meta: 'title="a.py"',
    });
    const html = renderToStaticMarkup(<CodeBlock model={model} />);
    expect(html).toContain("block__file");
    expect(html).toContain("tok-keyword");
  });

  it("renders callouts with their label", () => {
    const html = renderToStaticMarkup(
      <Callout kind="careful">Use a VM.</Callout>,
    );
    expect(html).toContain("callout--careful");
    expect(html).toContain("Careful");
  });
});

describe("lab", () => {
  it("marks rejected actions as dotted but still clickable", () => {
    const html = renderToStaticMarkup(
      <ActionButton state="rejected">cancel</ActionButton>,
    );
    expect(html).toContain("rv-btn--rejected");
    expect(html).not.toMatch(/\sdisabled[=>\s]/); // aria-disabled only: the click is still logged
  });

  it("fills only the current state", () => {
    const html = renderToStaticMarkup(
      <LabBench caption="runs here">
        <StateMark current>RUNNING</StateMark>
        <StateMark>QUEUED</StateMark>
      </LabBench>,
    );
    expect(html.match(/rv-state--current/g)).toHaveLength(1);
  });
});

describe("templates", () => {
  it("legal page: in short first, then numbered sections", () => {
    const html = renderToStaticMarkup(
      <LegalPage
        site="lab"
        title="Terms of Use"
        lastUpdated="[DATE]"
        inShort={[{ label: "reading", value: "free" }]}
        sections={[{ title: "Who runs this", body: <p>x</p> }]}
      />,
    );
    expect(html).toContain("last updated [DATE]");
    expect(html.indexOf("In short")).toBeLessThan(
      html.indexOf("Who runs this"),
    );
    expect(html).toContain("01.");
  });

  it("legal page: Portuguese chrome, English by default", () => {
    const html = renderToStaticMarkup(
      <LegalPage
        site="root"
        locale="pt-BR"
        title="Termos de Uso"
        lastUpdated="4 de outubro de 2026"
        inShort={[{ label: "contas", value: "nenhuma" }]}
        sections={[{ title: "Escopo", body: <p>x</p> }]}
      />,
    );
    expect(html).toContain("última atualização 4 de outubro de 2026");
    expect(html).toContain("Em resumo");
    expect(html).toContain("a versão curta primeiro");
    expect(html).toContain("vale para este site");
    expect(html).not.toContain("In short");
  });

  it("404 page: sticker, requested path slot, try instead", () => {
    const html = renderToStaticMarkup(
      <NotFoundPage
        locale="en"
        site="docs"
        line="this page moved"
        tryInstead={[{ label: "docs home", value: "start over", href: "/" }]}
      />,
    );
    // The title types itself, a character per span (typed-title.tsx).
    expect(html.replace(/<\/?span[^>]*>/g, "")).toContain(
      "I looked everywhere.",
    );
    expect(html).toContain("data-requested-path");
    expect(html).toContain("Try instead");
    expect(html).toContain('width="300"');
  });

  it("both templates name listen, which is not one of the four sites", () => {
    const legal = renderToStaticMarkup(
      <LegalPage
        site="listen"
        title="Privacy Policy"
        inShort={[{ label: "accounts", value: "one" }]}
        sections={[]}
      />,
    );
    expect(legal).toContain("listen · the short version first");
    const missing = renderToStaticMarkup(
      <NotFoundPage locale="en" site="listen" line="l" tryInstead={[]} />,
    );
    expect(missing).toContain('<span class="rv-requested__host">listen</span>');
  });
});

describe("styles", () => {
  it("defines every class the components render", async () => {
    const model = await highlightBlock({ code: "a", lang: "text" });
    const html = [
      renderToStaticMarkup(
        <Shell
          locale="en"
          site="lab"
          pages={pages}
          toc={[{ label: "x", href: "#x" }]}
          experiments={[{ label: "y", href: "/y" }]}
        >
          <IndexHeader name="n" line="l" />
          <Section number="01." title="t">
            <Callout>c</Callout>
          </Section>
          <CodeBlock model={model} />
          <LabBench caption="c">
            <StateMark current>a</StateMark>
            <ActionButton state="rejected" primary>
              b
            </ActionButton>
          </LabBench>
          <NotFoundPage locale="en" site="lab" line="l" tryInstead={[]} />
          <Pager locale="en" next={{ label: "NEXT", title: "t", href: "/" }} />
        </Shell>,
      ),
    ].join("");
    const missing = [...classesIn(html)].filter(
      (name) => !css.includes(`.${name}`),
    );
    expect(missing).toEqual([]);
  });
});

describe("assets", () => {
  it("has no duplicate image files", () => {
    const seen = new Map<string, string>();
    const walk = (dir: string) => {
      for (const entry of readdirSync(
        new URL(`../assets/${dir}`, import.meta.url),
        { withFileTypes: true },
      )) {
        const path = `${dir}${entry.name}`;
        if (entry.isDirectory()) walk(`${path}/`);
        else {
          const key = readFileSync(
            new URL(`../assets/${path}`, import.meta.url),
          ).toString("base64");
          expect(
            seen.get(key),
            `${path} duplicates ${seen.get(key)}`,
          ).toBeUndefined();
          seen.set(key, path);
        }
      }
    };
    walk("");
  });
});
