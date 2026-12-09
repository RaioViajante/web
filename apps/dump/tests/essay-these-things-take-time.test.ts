import fs from "node:fs";
import path from "node:path";

import { getPublishedPosts, POSTS_DIRECTORY } from "@/lib/posts";
import { getPostDetails } from "@/lib/post-details";
import { publishedPostPaths } from "@/lib/published-routes.generated";

// The approved identity of the essay: shared contentId, Portuguese original,
// English translation, both published. The body is checked by the parity and
// language-annotation suites; its English fragments, the two song titles, are
// pinned here because those suites would not notice them disappear. The links
// to earlier posts are pinned too: the parity suite checks that both versions
// name the same works, not which works they are.
const ID = "essas-coisas-levam-tempo";
const PT_SLUG = "essas-coisas-levam-tempo";
const EN_SLUG = "these-things-take-time";
const DUMP = "https://dump.raioviajante.com";
const version = (locale: "en" | "pt-BR") =>
  getPublishedPosts(locale).find((post) => post.contentId === ID)!;
const source = (slug: string) =>
  fs.readFileSync(path.join(POSTS_DIRECTORY, `${slug}.mdx`), "utf8");
const englishSpans = (slug: string) =>
  [...source(slug).matchAll(/<span lang="en">([^<>]+)<\/span>/g)].map(
    (match) => match[1],
  );
const links = (slug: string) =>
  [...source(slug).matchAll(/(?<!!)\[[^\]]*\]\(([^)]+)\)/g)].map(
    (match) => match[1],
  );

describe("These Things Take Time", () => {
  it("is a Portuguese original with an English translation, dated once", () => {
    const en = version("en");
    const pt = version("pt-BR");
    expect([pt.slug, pt.title, pt.originalLocale]).toEqual([
      PT_SLUG,
      "Essas Coisas Levam Tempo",
      "pt-BR",
    ]);
    expect([en.slug, en.title, en.originalLocale]).toEqual([
      EN_SLUG,
      "These Things Take Time",
      "pt-BR",
    ]);
    expect(pt.description).toBe(
      "Sobre aprender a trabalhar em um sistema que já existia antes de mim, compreender suas regras e contribuir enquanto ainda descubro como tudo funciona.",
    );
    expect(en.description).toBe(
      "About learning to work on a system that existed before me, understanding its rules, and contributing while I'm still figuring out how everything works.",
    );
    expect(en.publishedAt).toBe("2026-12-06");
    expect(pt.publishedAt).toBe(en.publishedAt);
    expect([en.updatedAt, pt.updatedAt]).toEqual([undefined, undefined]);
    expect(en.tags).toEqual(["personal", "writing"]);
    expect(pt.tags).toEqual(en.tags);
  });

  it("is published in both languages, with a route in the manifest", () => {
    expect([version("en").draft, version("pt-BR").draft]).toEqual([
      false,
      false,
    ]);
    expect(publishedPostPaths.en).toContain(`/posts/${EN_SLUG}`);
    expect(publishedPostPaths["pt-BR"]).toContain(`/pt/posts/${PT_SLUG}`);
  });

  it("keeps its four sections, in the same order in both languages", () => {
    expect(getPostDetails(version("en")).headings.map((h) => h.title)).toEqual([
      "A system that existed before me",
      "Knowing how to program, understanding the problem",
      "Between understanding and predicting",
      "The other side of the screen",
    ]);
    expect(
      getPostDetails(version("pt-BR")).headings.map((h) => h.title),
    ).toEqual([
      "Um sistema que existia antes de mim",
      "Saber programar, entender o problema",
      "Entre entender e prever",
      "Do outro lado da tela",
    ]);
  });

  it("marks the two song titles as English in the Portuguese original only", () => {
    expect(englishSpans(PT_SLUG)).toEqual([
      "Heaven Knows I'm Miserable Now",
      "These Things Take Time",
    ]);
    expect(englishSpans(EN_SLUG)).toEqual([]);
  });

  it("links the earlier posts it mentions, each in its own language", () => {
    expect(links(PT_SLUG)).toEqual([
      `${DUMP}/pt/posts/eu-estava-procurando-um-emprego`,
      `${DUMP}/pt/posts/comecei-a-projetar-uma-linguagem-antes-de-conseguir-compilar-uma`,
      `${DUMP}/pt/posts/comecei-a-escrever-as-falhas-antes-das-funcionalidades`,
      `${DUMP}/pt/posts/eu-queria-um-lugar-para-guardar-todas-essas-musicas`,
      `${DUMP}/pt/posts/dei-mais-de-um-deadline-para-uma-unica-operacao`,
    ]);
    expect(links(EN_SLUG)).toEqual([
      `${DUMP}/posts/i-was-looking-for-a-job`,
      `${DUMP}/posts/started-designing-a-language-before-i-could-compile-one`,
      `${DUMP}/posts/started-writing-down-the-failures-before-the-features`,
      `${DUMP}/posts/i-wanted-somewhere-to-put-all-these-songs`,
      `${DUMP}/posts/gave-one-operation-more-than-one-deadline`,
    ]);
  });
});
