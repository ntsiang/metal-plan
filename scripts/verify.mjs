// Exercise the compiled UI on its own loopback origin, independent of npm run dev.
import { preview } from "vite";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";

const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
try {
  const url = "http://127.0.0.1:" + server.httpServer.address().port + "/";
  const denied = await fetch(url + "local/nox", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://example.invalid",
    },
    body: "{}",
  });
  assert.equal(
    denied.status,
    403,
    "Reject unexpected origins before any sandbox lookup",
  );
  for (const suite of ["smoke", "accessibility"]) {
    const child = spawn(process.execPath, ["tests/" + suite + ".mjs", url], {
      stdio: "inherit",
    });
    const [code] = await once(child, "exit");
    assert.equal(code, 0, suite + " failed");
  }
} finally {
  await server.close();
}
