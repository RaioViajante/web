import { themeColor } from "@raioviajante/design/theme-color";

export async function GET() {
  const color = await themeColor();
  return new Response(
    JSON.stringify({
      name: "listen",
      short_name: "listen",
      start_url: "/",
      scope: "/",
      display: "standalone",
      theme_color: color,
      background_color: color,
      icons: [
        { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/icon.png", sizes: "512x512", type: "image/png" },
        {
          src: "/icon-maskable.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "maskable",
        },
      ],
    }),
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
