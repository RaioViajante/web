import { readdirSync, readFileSync, statSync } from "node:fs";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { orderUpBrand, orderUpCard, orderUpTour } from "../components/order-up";

const dir = new URL("../assets/projects/order-up/", import.meta.url);
const files = readdirSync(dir);
const budget = JSON.parse(
  readFileSync(new URL("../../../perf/budgets.json", import.meta.url), "utf8"),
).largestImage as number;

describe("Order Up! case images", () => {
  it("have the steps and boards of the approved tour", () => {
    expect(orderUpTour.desktop).toHaveLength(24);
    expect(orderUpTour.mobile).toHaveLength(20);
    expect(orderUpBrand.boards.map(({ key }) => key)).toEqual([
      "mark",
      "system",
      "flow",
    ]);
    expect(orderUpCard.desktop).toHaveLength(4);
    expect(orderUpCard.mobile).toHaveLength(4);
  });

  it("stay under the single-image budget and carry no metadata", async () => {
    expect(files.length).toBe(148);
    for (const name of files) {
      const file = new URL(name, dir);
      expect(statSync(file).size, name).toBeLessThanOrEqual(budget);
      const meta = await sharp(file.pathname).metadata();
      expect(meta.format, name).toBe("webp");
      expect(meta.exif ?? meta.xmp ?? meta.iptc, name).toBeUndefined();
    }
  });

  it("declare each largest variant's real width and height", async () => {
    const images = [
      ...orderUpTour.desktop.flatMap(({ shot, thumb }) => [shot, thumb]),
      ...orderUpTour.mobile.flatMap(({ shot, thumb }) => [shot, thumb]),
      orderUpBrand.cover,
      ...orderUpBrand.boards.map(({ image }) => image),
      ...orderUpCard.desktop,
    ];
    for (const image of images) {
      const name = image.src.split("/").pop()!;
      const meta = await sharp(new URL(name, dir).pathname).metadata();
      expect([meta.width, meta.height], name).toEqual([
        image.width,
        image.height,
      ]);
    }
  });
});
