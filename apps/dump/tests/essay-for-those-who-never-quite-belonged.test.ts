import { getPublishedPosts } from "@/lib/posts";
import { getPostDetails } from "@/lib/post-details";

// The approved identity of the essay: shared contentId, English original,
// reviewed Portuguese translation. The body is checked by the parity suite.
const ID = "for-those-who-never-quite-belonged";
const version = (locale: "en" | "pt-BR") =>
  getPublishedPosts(locale).find((post) => post.contentId === ID)!;

describe("For Those Who Never Quite Belonged", () => {
  it("is an English original with a Portuguese translation, dated once", () => {
    const en = version("en");
    const pt = version("pt-BR");
    expect([en.slug, en.title, en.originalLocale]).toEqual([
      "for-those-who-never-quite-belonged",
      "For Those Who Never Quite Belonged",
      "en",
    ]);
    expect([pt.slug, pt.title, pt.originalLocale]).toEqual([
      "para-aqueles-que-nunca-se-sentiram-pertencentes",
      "Para Aqueles Que Nunca Se Sentiram Pertencentes",
      "en",
    ]);
    expect(en.description).toBe(
      "About a few songs, a guitar, and how strange it is to grow into someone you don't quite recognize yet.",
    );
    expect(pt.description).toBe(
      "Sobre algumas músicas, um violão e como é estranho crescer até virar alguém que você ainda não reconhece muito bem.",
    );
    expect(pt.publishedAt).toBe(en.publishedAt);
    expect(en.tags).toEqual(pt.tags);
  });

  it("keeps its five sections, in the same order in both languages", () => {
    expect(getPostDetails(version("en")).headings.map((h) => h.title)).toEqual([
      "The first song I learned",
      "Songs that don't pretend",
      "Everybody is welcome",
      "People rather than places",
      "A little more free lately",
    ]);
    expect(
      getPostDetails(version("pt-BR")).headings.map((h) => h.title),
    ).toEqual([
      "A primeira música que aprendi",
      "Músicas que não fingem",
      "Todo mundo é bem-vindo",
      "Pessoas, e não lugares",
      "Um pouco mais livre ultimamente",
    ]);
  });
});
