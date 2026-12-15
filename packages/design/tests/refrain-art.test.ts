import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { refrainArt } from "../components/refrain";

const dir = new URL("../assets/projects/refrain/", import.meta.url);

describe("Refrain card art", () => {
  it("declares each image's real width and height", async () => {
    for (const image of Object.values(refrainArt)) {
      const name = image.src.split("/").pop()!;
      const meta = await sharp(new URL(name, dir).pathname).metadata();
      expect([meta.width, meta.height], name).toEqual([
        image.width,
        image.height,
      ]);
    }
  });
});
