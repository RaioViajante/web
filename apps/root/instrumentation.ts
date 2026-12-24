import type { Instrumentation } from "next";
import { requestErrorLogger } from "@raioviajante/observability";

// Server errors as one JSON line on stdout (docs/observability.md).
export const onRequestError: Instrumentation.onRequestError =
  requestErrorLogger("root");
