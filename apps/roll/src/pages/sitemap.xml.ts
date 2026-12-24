import { sitemapResponse } from "../../../../seo/metadata";
import { ROLL } from "../../../../site/sites";
import { paths } from "../lib/site";

export const GET = () => sitemapResponse(ROLL.href, paths);
