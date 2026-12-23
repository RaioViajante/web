import type { SearchEntry } from "@raioviajante/design/search";
import { siteOrigins } from "../../../../../site/sites";
import {
  ptNavigation,
  ptPageSeo,
  ptProjectsCopy,
  ptSearchDescriptions,
} from "../../../lib/pt";
import { projects } from "../../../lib/projects";
import { routes } from "../../../lib/routes";

export const dynamic = "force-static";

/**
 * Root's Portuguese index: only the pages published in Portuguese, each
 * stating `pt-BR`. Search itself is not indexed. Root participates in
 * Portuguese, so the shared search reads it.
 */
export function GET() {
  // Setup is linked from the home page rather than the navigation, as in
  // English; All projects comes last so the numbers keep matching the sidebar.
  const pages = [
    ...ptNavigation,
    { key: "setup" as const, label: "setup" },
    { key: "projects-all" as const, label: "todos os projetos" },
    { key: "projects-stucco" as const, label: "case Stucco." },
    { key: "projects-quadra" as const, label: "case Quadra" },
    { key: "projects-order-up" as const, label: "case Order Up!" },
    { key: "cv" as const, label: "currículo" },
  ];
  const entries: SearchEntry[] = pages.map(({ key, label }, index) => ({
    site: "root",
    locale: "pt-BR",
    title: key === "home" ? "início" : (ptPageSeo[key]?.title ?? label),
    href: siteOrigins.root + routes[key]["pt-BR"]!,
    description: ptSearchDescriptions[key] ?? "",
    number: `${String(index).padStart(2, "0")}.`,
  }));
  const projectEntries: SearchEntry[] = projects.map((project, index) => ({
    site: "root",
    locale: "pt-BR",
    title: project.name,
    href: `${siteOrigins.root}${routes[project.featured ? "projects" : "projects-all"]["pt-BR"]}#${project.id}`,
    description: ptProjectsCopy.projects[project.id].description,
    number: `${String(index + 1).padStart(2, "0")}.`,
  }));
  return Response.json([...entries, ...projectEntries], {
    headers: { "Access-Control-Allow-Origin": "*" },
  });
}
