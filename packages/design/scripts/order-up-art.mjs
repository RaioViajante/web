/**
 * Derives the Order Up! case images from the owner's case kit, which stays
 * out of the repository, and writes the module that imports them:
 *
 *   pnpm --filter @raioviajante/design order-up-art <path to the kit>
 *
 * The kit folder (`order-up/`) holds `prints/desktop/` and `prints/celular/`
 * (the tour screenshots, PNG), `marca/` (the identity boards) and
 * `card-projetos/` (the four desktop screens of the card). Every width is
 * capped below the single-image budget (perf/budgets.json) by lowering the
 * quality. Output never carries the sources' metadata. The case's social card
 * draws JPEG copies of some of these, made by scripts/social-art.mjs.
 */
import { mkdir, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import sharp from "sharp";

export const ceiling = 140 * 1024;
const target = fileURLToPath(
  new URL("../assets/projects/order-up/", import.meta.url),
);
const moduleFile = fileURLToPath(
  new URL("../components/order-up.ts", import.meta.url),
);

/**
 * The tour, in order: key, source file, the demo's route and the group the
 * caption names. The routes are the demo's own hash routes.
 */
export const tour = {
  desktop: [
    ["site", "01-site", "#site", "website"],
    ["benefits", "02-benefits", "#site", "website"],
    ["page", "03-page", "#site", "website"],
    ["kds", "04-kds", "#site", "website"],
    ["steps", "05-steps", "#site", "website"],
    ["plans", "06-plans", "#site", "website"],
    ["faq", "07-faq", "#site", "website"],
    ["pricing", "08-pricing", "#pricing", "website"],
    ["compare", "09-compare", "#pricing", "website"],
    ["help", "10-help", "#help", "website"],
    ["signup", "11-signup", "#signup", "access"],
    ["golive", "12-golive", "#signup", "access"],
    ["signin", "13-signin", "#signin", "access"],
    ["today", "14-today", "#today", "restaurant"],
    ["orders", "15-orders", "#orders", "restaurant"],
    ["new", "16-new", "#orders", "restaurant"],
    ["kitchen", "17-kitchen", "#kitchen", "kitchen"],
    ["bumped", "18-bumped", "#kitchen", "kitchen"],
    ["menu", "19-menu", "#menu", "restaurant"],
    ["storefront", "20-storefront", "#storefront", "restaurant"],
    ["customers", "21-customers", "#customers", "restaurant"],
    ["promos", "22-promos", "#promos", "restaurant"],
    ["reports", "23-reports", "#reports", "restaurant"],
    ["settings", "24-settings", "#settings", "restaurant"],
  ],
  mobile: [
    ["store", "01-store", "#store", "guest"],
    ["list", "02-list", "#store", "guest"],
    ["item", "03-item", "#store-item", "guest"],
    ["options", "04-options", "#store-item", "guest"],
    ["bag", "05-bag", "#store-checkout", "guest"],
    ["pay", "06-pay", "#store-checkout", "guest"],
    ["status", "07-status", "#store-status", "guest"],
    ["site", "08-site", "#site", "website"],
    ["form", "09-form", "#site", "website"],
    ["benefits", "10-benefits", "#site", "website"],
    ["paloma", "11-paloma", "#store-paloma", "guest"],
    ["plans", "12-plans", "#site", "website"],
    ["orders", "13-orders", "#orders", "restaurant"],
    ["kitchen", "14-kitchen", "#kitchen", "kitchen"],
    ["steps", "15-steps", "#site", "website"],
    ["faq", "16-faq", "#site", "website"],
    ["signin", "17-signin", "#signin", "access"],
    ["signup", "18-signup", "#signup", "access"],
    ["help", "19-help", "#help", "website"],
    ["customers", "20-customers", "#customers", "restaurant"],
  ],
};

/** The card's slideshow: the kit's four browser screens, and four tour screens in the phone. */
export const cardSlides = {
  desktop: ["1-orders", "2-kitchen", "3-today", "4-site"],
  mobile: ["store", "item", "pay", "status"],
};

/**
 * The identity: the cover and three boards, by key and source file. The
 * kit's file names do not match their pictures: the red cover is
 * `03-flow.png` and "one order, three screens" is `00-capa.png`.
 */
export const brand = {
  cover: "03-flow",
  boards: [
    ["mark", "01-mark"],
    ["system", "02-system"],
    ["flow", "00-capa"],
  ],
};

async function derive(source, name, width, quality) {
  for (let q = quality; ; q -= 6) {
    const { data, info } = await sharp(source)
      .resize({ width, withoutEnlargement: true, kernel: "lanczos3" })
      .webp({ quality: q, effort: 6 })
      .toBuffer({ resolveWithObject: true });
    if (data.length <= ceiling || q <= 40) {
      if (data.length > ceiling) throw new Error(`${name} is too large`);
      await writeFile(join(target, name), data);
      return { name, width: info.width, height: info.height };
    }
  }
}

async function variants(source, stem, widths, quality) {
  const out = [];
  for (const width of widths)
    out.push(await derive(source, `${stem}-${width}.webp`, width, quality));
  return out;
}

const identifier = (name) =>
  name
    .replace(/\.(webp|jpg)$/, "")
    .replace(/^(\d)/, "n$1")
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, char) => char.toUpperCase());

async function main(kit) {
  if (!kit) throw new Error("Pass the path to the case kit folder");
  const source = (...parts) => join(kit, ...parts);
  const folder = { desktop: "desktop", mobile: "celular" };
  await rm(target, { recursive: true, force: true });
  await mkdir(target, { recursive: true });
  const imports = [];
  const use = (item) => {
    imports.push(item.name);
    return identifier(item.name);
  };
  const entry = (items) =>
    `image(${items.at(-1).width}, ${items.at(-1).height}, ${items
      .map((item) => `[${use(item)}, ${item.width}]`)
      .join(", ")})`;

  const steps = async (device, widths, thumb) => {
    const out = [];
    for (const [key, file, url, group] of tour[device]) {
      const stem = `${device}-${key}`;
      const png = source("prints", folder[device], `${file}.png`);
      const full = await variants(png, stem, widths, 78);
      const [small] = await variants(png, `${stem}-thumb`, [thumb], 62);
      out.push(
        `{ key: ${JSON.stringify(key)}, url: ${JSON.stringify(url)}, group: ${JSON.stringify(group)}, shot: ${entry(full)}, thumb: ${entry([small])} }`,
      );
    }
    return `[${out.join(", ")}]`;
  };
  const desktop = await steps("desktop", [800, 1440], 240);
  const mobile = await steps("mobile", [320, 640], 120);

  const board = async (file, stem) =>
    entry(
      await variants(source("marca", `${file}.png`), stem, [800, 1480], 80),
    );
  const cover = await board(brand.cover, "brand-cover");
  const boards = [];
  for (const [key, file] of brand.boards)
    boards.push(
      `{ key: ${JSON.stringify(key)}, image: ${await board(file, `brand-${key}`)} }`,
    );

  const cardDesktop = [];
  for (const file of cardSlides.desktop)
    cardDesktop.push(
      entry(
        await variants(
          source("card-projetos", `${file}.png`),
          `card-${file.replace(/^\d-/, "")}`,
          [640, 1200],
          78,
        ),
      ),
    );
  const pick = (keys) =>
    `[${keys
      .map((key) => tour.mobile.findIndex(([k]) => k === key))
      .map((index) => `orderUpTour.mobile[${index}].shot`)
      .join(", ")}]`;

  await writeFile(
    moduleFile,
    `// Generated by scripts/order-up-art.mjs; never edit by hand.
// The images of the Order Up! case, kept out of every other page's bundle.
${imports.map((name) => `import ${identifier(name)} from "../assets/projects/order-up/${name}";`).join("\n")}

type StaticAsset = string | { src: string };

const url = (asset: StaticAsset) =>
  typeof asset === "string" ? asset : asset.src;

export interface OrderUpImage {
  src: string;
  srcSet: string;
  width: number;
  height: number;
}

const image = (
  width: number,
  height: number,
  ...variants: [StaticAsset, number][]
): OrderUpImage => ({
  src: url(variants.at(-1)![0]),
  srcSet: variants.map(([asset, w]) => \`\${url(asset)} \${w}w\`).join(", "),
  width,
  height,
});

export const orderUpTour = { desktop: ${desktop}, mobile: ${mobile} } as const;
export const orderUpBrand = { cover: ${cover}, boards: [${boards.join(", ")}] } as const;
/** The card art: the screens its browser and phone cycle through. */
export const orderUpCard = {
  desktop: [${cardDesktop.join(", ")}],
  mobile: ${pick(cardSlides.mobile)},
} as const;
`,
  );
  console.log(`${imports.length} images`);
}

if (process.argv[1] === fileURLToPath(import.meta.url))
  await main(process.argv[2]);
