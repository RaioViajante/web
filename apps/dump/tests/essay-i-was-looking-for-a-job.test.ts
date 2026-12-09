import fs from "node:fs";
import path from "node:path";

import { getPublishedPosts, POSTS_DIRECTORY } from "@/lib/posts";
import { getPostDetails } from "@/lib/post-details";
import { publishedPostPaths } from "@/lib/published-routes.generated";

// The approved identity of the essay: shared contentId, Portuguese original,
// English translation, both published. The body is checked by the parity and
// language-annotation suites; its English fragments, the two quoted lines of
// the song, are pinned here because those suites would not notice them
// disappear.
const ID = "eu-estava-procurando-um-emprego";
const PT_SLUG = "eu-estava-procurando-um-emprego";
const EN_SLUG = "i-was-looking-for-a-job";
const version = (locale: "en" | "pt-BR") =>
  getPublishedPosts(locale).find((post) => post.contentId === ID)!;
const englishSpans = (slug: string) =>
  [
    ...fs
      .readFileSync(path.join(POSTS_DIRECTORY, `${slug}.mdx`), "utf8")
      .matchAll(/<span lang="en">([^<>]+)<\/span>/g),
  ].map((match) => match[1]);

describe("I Was Looking for a Job", () => {
  it("is a Portuguese original with an English translation, dated once", () => {
    const en = version("en");
    const pt = version("pt-BR");
    expect([pt.slug, pt.title, pt.originalLocale]).toEqual([
      PT_SLUG,
      "Eu Estava Procurando um Emprego",
      "pt-BR",
    ]);
    expect([en.slug, en.title, en.originalLocale]).toEqual([
      EN_SLUG,
      "I Was Looking for a Job",
      "pt-BR",
    ]);
    expect(en.description).toBe(
      "About getting what I wanted, becoming a beginner again, and the fear of getting used to good things.",
    );
    expect(pt.description).toBe(
      "Sobre conseguir aquilo que eu queria, voltar a ser iniciante e o receio de me acostumar com as coisas boas.",
    );
    expect(en.publishedAt).toBe("2026-11-29");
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
      "Getting used to good things",
      "A beginner again",
      "Life decided to happen all at once",
      "Before it feels normal",
    ]);
    expect(
      getPostDetails(version("pt-BR")).headings.map((h) => h.title),
    ).toEqual([
      "Me acostumar com as coisas boas",
      "Iniciante de novo",
      "A vida resolveu acontecer toda de uma vez",
      "Antes de parecer normal",
    ]);
  });

  it("marks the two quoted song lines as English in the Portuguese original only", () => {
    expect(englishSpans(PT_SLUG)).toEqual([
      "I was looking for a job, and then I found a job",
      "and heaven knows I'm miserable now",
    ]);
    expect(englishSpans(EN_SLUG)).toEqual([]);
  });
});
