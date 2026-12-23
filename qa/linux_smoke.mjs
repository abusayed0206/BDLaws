// Drives the packaged Linux app through WebKitWebDriver.
// Usage: node qa/linux_smoke.mjs <app binary or AppImage> <screenshot prefix>
import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { writeFileSync } from "node:fs";

const [app, prefix] = process.argv.slice(2);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

async function call(method, path, body) {
  const response = await fetch(`http://127.0.0.1:4444${path}`, {
    method,
    body: body && JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  });
  const { value } = await response.json();
  if (!response.ok) throw new Error(`${path}: ${JSON.stringify(value)}`);
  return value;
}

const driver = spawn("WebKitWebDriver", ["--port=4444"], {
  stdio: "inherit",
  env: { ...process.env, TAURI_AUTOMATION: "true", TAURI_WEBVIEW_AUTOMATION: "true" },
});
try {
  await sleep(2000);
  const options = { "webkitgtk:browserOptions": { binary: resolve(app), args: [] } };
  const { sessionId } = await call("POST", "/session", { capabilities: { alwaysMatch: options } });
  const session = `/session/${sessionId}`;
  const js = (script) => call("POST", `${session}/execute/sync`, { script, args: [] });
  const shot = async (name) =>
    writeFileSync(`${prefix}-${name}.png`, Buffer.from(await call("GET", `${session}/screenshot`), "base64"));
  async function until(what, seconds, script) {
    for (let i = 0; i < seconds; i++) {
      if (await js(`return ${script}`).catch(() => false)) return;
      await sleep(1000);
    }
    await shot("failed");
    throw new Error(`Timed out waiting for: ${what}`);
  }
  const rows = "document.querySelectorAll('main button p.font-semibold').length > 5";

  await until("a screen", 60, `!!document.querySelector('.bg-green-100, .max-w-md button') || ${rows}`);
  if (!(await js(`return ${rows}`))) {
    await shot("1-first-launch");
    await js("document.querySelector('.max-w-md button').click()");
    await until("the database", 420, "!!document.querySelector('.bg-green-100')");
    await js("document.querySelector('.bg-green-100').closest('.text-center').querySelector('button').click()");
  }
  await until("the list of laws", 30, rows);
  await js("document.querySelector('main button p.font-semibold').closest('button').click()");
  await until("an open law", 30, "document.querySelector('main').lastElementChild.innerText.length > 300");
  await sleep(1000);
  await shot("2-law");
  await call("DELETE", session);
  console.log("Linux app works: download, list and reading");
} finally {
  driver.kill();
}
