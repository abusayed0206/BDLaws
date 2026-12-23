// Drives the debug app on a running emulator through the WebView's DevTools connection.
// Usage: node qa/android_smoke.mjs <file.apk> <screenshot folder>
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const [apk, out] = process.argv.slice(2);
const APP = "app.sayed.laws";
const adb = (...args) => execFileSync("adb", args, { maxBuffer: 1 << 26 });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const shot = (name) => writeFileSync(`${out}/${name}.png`, adb("exec-out", "screencap", "-p"));
const running = () => {
  try {
    return adb("shell", "pidof", APP).toString().trim();
  } catch {
    return "";
  }
};

async function until(what, seconds, check) {
  for (let i = 0; i < seconds; i++) {
    const value = await Promise.resolve().then(check).catch(() => null);
    if (value) return value;
    await sleep(1000);
  }
  shot("failed");
  throw new Error(`Timed out waiting for: ${what}`);
}

mkdirSync(out, { recursive: true });
// A slow emulator shows "Pixel Launcher isn't responding" over the app
adb("shell", "settings", "put", "global", "hide_error_dialogs", "1");
adb("install", "-r", apk);
adb("shell", "monkey", "-p", APP, "-c", "android.intent.category.LAUNCHER", "1");

const pid = await until("the app process", 30, running);
adb("forward", "tcp:9222", `localabstract:webview_devtools_remote_${pid}`);
const page = await until("the app page", 60, async () =>
  (await (await fetch("http://127.0.0.1:9222/json")).json()).find((p) => p.type === "page"));

const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => Object.assign(socket, { onopen: resolve, onerror: reject }));
let id = 0;
const js = (expression) =>
  new Promise((resolve, reject) => {
    const mine = ++id;
    const onMessage = ({ data }) => {
      const message = JSON.parse(data);
      if (message.id !== mine) return;
      socket.removeEventListener("message", onMessage);
      const { result, exceptionDetails } = message.result;
      exceptionDetails ? reject(new Error(exceptionDetails.exception.description)) : resolve(result.value);
    };
    socket.addEventListener("message", onMessage);
    setTimeout(() => reject(new Error("The app stopped answering")), 15000);
    socket.send(JSON.stringify({ id: mine, method: "Runtime.evaluate", params: { expression, returnByValue: true } }));
  });
// Real taps, not click(): the WebView skips history entries that were made without one.
async function tap(expression) {
  const point = await js(`{
    const box = (${expression}).getBoundingClientRect();
    [(box.x + box.width / 2) * devicePixelRatio, (box.y + box.height / 2) * devicePixelRatio].join(" ");
  }`);
  adb("shell", "input", "tap", ...point.split(" ").map((n) => String(Math.round(Number(n)))));
}
const visible = (name) => `[...document.querySelectorAll('[data-test="${name}"]')].filter((e) => e.offsetParent)`;
const press = (name) => tap(`${visible(name)}[0]`);
const listShown = `${visible("law")}.length > 5`;
const back = () => adb("shell", "input", "keyevent", "KEYCODE_BACK");

await until("the download button", 30, () => js(`${visible("download")}.length > 0`));
shot("1-first-launch");
await press("download");
await until("the database", 420, () => js(`${visible("continue")}.length > 0`));
await press("continue");

await until("the list of laws", 30, () => js(listShown));
shot("2-home");
const overflow = await js("document.documentElement.scrollWidth - innerWidth");
if (overflow > 0) throw new Error(`Home is ${overflow}px wider than the screen`);

await js(`{
  const input = document.querySelector('[data-test="search-input"]');
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "তথ্য অধিকার");
  input.dispatchEvent(new Event("input", { bubbles: true }));
}`);
await sleep(500);
await press("search-button");
await until("search results", 30, () => js(`${visible("result")}.length > 0`));
shot("3-search");
await press("result");
await until("the law of a result", 30, () => js(`document.querySelector('[data-test="law-text"]')?.textContent.length > 300`));
await sleep(1000);
shot("4-law-section");
back();
await until("the results after Back", 15, () => js(`${visible("result")}.length > 0`));
back();
await until("the list after Back from search", 15, () => js(listShown));
if (!running()) throw new Error("Back from search closed the app");

await press("law");
await until("an open law", 30, () => js(`document.querySelector('[data-test="law-text"]')?.textContent.length > 300`));
await sleep(1000);
shot("4-law");
await press("ask-ai");
await until("the AI menu", 5, () => js(`getComputedStyle(document.querySelector('[data-test="ai-menu"]')).visibility === "visible"`));
shot("4-law-ai-menu");
back();
await until("the list after Back from a law", 15, () => js(listShown));
if (!running()) throw new Error("Back closed the app");

await press("nav-settings");
await until("Settings", 15, () => js("!!document.querySelector('#font-select')"));
shot("5-settings");
await press("nav-about");
await until("About", 15, () => js("document.querySelector('main').innerText.includes('Abu Sayed')"));
shot("5-about");
back();
back();
await until("the list after leaving About and Settings", 15, () => js(listShown));
back();
await until("Back on the first screen closes the app", 15, () =>
  !adb("shell", "dumpsys", "activity", "activities").toString().match(/topResumedActivity.*app\.sayed\.laws/));
console.log("Android app works: download, search, reading, Back, settings and about");
socket.close();
