import { readFileSync } from "node:fs";
import { defineConfig } from "orval";
import type { OpenApiDocument } from "@orval/core";

// SmaugProject-Backend api-docs@81b4c173a516eedc082df2635da3ca58d5111690
// git show <commit>:docs/openapi.json. All 69 operations match main@f45a3786452642794b5b3291507bdf98c9fc2015.
// BACKEND-ANALYSIS.md covered 52. The 17 additions include collections,
// dashboards, search and exports. Roadmap-only routes are excluded.
const spec: OpenApiDocument = JSON.parse(
  readFileSync("openapi/smaug.json", "utf8"),
);
const paths: OpenApiDocument["paths"] = {};
for (const [path, item] of Object.entries(spec.paths ?? {})) {
  if (!path.startsWith("/api/v1/"))
    throw new Error(`Unexpected API path: ${path}`);
  // Axios owns the versioned base URL. Export responses declare file MIME
  // types without schemas, so explicitly select binary transport for Orval.
  const response = item.get?.responses?.["200"];
  if (path.endsWith("/export") && response && "content" in response) {
    for (const media of Object.values(response.content ?? {})) {
      media.schema = { type: "string", format: "binary" };
    }
  }
  paths[path.slice("/api/v1".length)] = item;
}

export default defineConfig({
  smaug: {
    input: { target: { ...spec, paths } },
    output: {
      target: "src/shared/api/generated/smaug.ts",
      client: "axios-functions",
      urlEncodeParameters: true,
      mode: "single",
      override: {
        mutator: { path: "./src/shared/api/http.ts", name: "request" },
        operationName(operation, route) {
          const name = operation.operationId!.split("_api_v1")[0];
          const unique =
            route.startsWith("/collections/") && name.endsWith("_permissions")
              ? name.replace("_permissions", "_collection_permissions")
              : name;
          return unique.replace(/_([a-z])/g, (_, letter: string) =>
            letter.toUpperCase(),
          );
        },
      },
    },
  },
});
