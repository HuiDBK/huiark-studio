import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdirSync } from "node:fs";
import { StudioCache } from "./cache.js";
import type { Roots } from "./library.js";
import { startStudio, studioPort } from "./server.js";

const workspace = resolve(process.env.STUDIO_HOME || ".studio");
export async function startStudioService(
  roots: Roots = { workspace, cache: resolve(workspace, "cache") },
  port = studioPort,
) {
  mkdirSync(resolve(roots.workspace, "videos"), { recursive: true, mode: 0o700 });
  const cache = new StudioCache(roots.cache);
  try {
    const http = await startStudio(cache, roots, port);
    let closing: Promise<void> | undefined;
    return {
      origin: http.origin,
      close() {
        return closing ??= http.close().finally(() => cache.close());
      },
    };
  } catch (error) {
    cache.close();
    throw error;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const service = await startStudioService();
    const stop = () => void service.close().catch(() => {
      console.error(JSON.stringify({ event: "studio_close_failed" }));
      process.exitCode = 1;
    });
    process.once("SIGINT", stop);
    process.once("SIGTERM", stop);
    console.log(JSON.stringify({ event: "studio_ready", origin: service.origin }));
  } catch (error) {
    const code = (error as NodeJS.ErrnoException | null)?.code;
    console.error(JSON.stringify({
      event: "studio_unavailable",
      code: typeof code === "string" && /^[A-Z0-9_]{1,64}$/.test(code) ? code : "UNKNOWN",
    }));
    process.exitCode = 1;
  }
}
