import { defineConfig, type ViteDevServer, type PreviewServer } from "vite";
import { lookup, stock } from "./src/nox.ts";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
function key() {
  if (process.env.NOX_API_KEY) return process.env.NOX_API_KEY.trim();
  try {
    return readFileSync(
      join(homedir(), ".config", "metal-plan", "sandbox-key"),
      "utf8",
    ).trim();
  } catch {
    return "";
  }
}
function install(server: ViteDevServer | PreviewServer) {
  server.middlewares.use("/local/nox", async (req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    const host = req.headers.host;
    if (
      !host ||
      !/^127\.0\.0\.1:\d+$/.test(host) ||
      req.headers.origin !== "http://" + host ||
      req.method !== "POST" ||
      req.headers["content-type"] !== "application/json"
    ) {
      res.statusCode = 403;
      res.end("{}");
      return;
    }
    try {
      let raw = "";
      for await (const c of req) {
        raw += c;
        if (raw.length > 16000) throw Error();
      }
      const { jobs, estimate, drops } = JSON.parse(raw);
      if (drops === true) {
        if (!key()) {
          res.end(JSON.stringify({ configured: false }));
          return;
        }
        res.end(
          JSON.stringify({
            configured: true,
            rows: await stock(jobs[0], key()),
          }),
        );
        return;
      }
      const secret = estimate === true ? key() : "";
      res.end(
        JSON.stringify({
          ...(await lookup(jobs, secret)),
          configured: Boolean(key()),
        }),
      );
    } catch (e) {
      res.statusCode = 502;
      res.end(
        JSON.stringify({
          error:
            e instanceof Error && /^Sandbox HTTP [0-9]{3}$/.test(e.message)
              ? e.message
              : "Check the sandbox connection, test key and plate specifications.",
        }),
      );
    }
  });
}
export default defineConfig({
  plugins: [
    {
      name: "local-sandbox",
      configureServer: install,
      configurePreviewServer: install,
    },
  ],
});
