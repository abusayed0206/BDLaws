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
const rows = "document.querySelectorAll('main button p.font-semibold').length";
const back = () => adb("shell", "input", "keyevent", "KEYCODE_BACK");

await until("the download button", 30, () => js("!!document.querySelector('button')"));
shot("1-first-launch");
await tap("document.querySelector('button')");
await until("the database", 420, () => js("!!document.querySelector('.bg-green-100')"));
await tap("document.querySelector('.bg-green-100').closest('.text-center').querySelector('button')");

await until("the list of laws", 30, () => js(`${rows} > 5`));
shot("2-home");
const overflow = await js("document.documentElement.scrollWidth - innerWidth");
if (overflow > 0) throw new Error(`Home is ${overflow}px wider than the screen`);

await js(`{
  const input = document.querySelector("main input");
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "তথ্য অধিকার");
  input.dispatchEvent(new Event("input", { bubbles: true }));
}`);
await sleep(500);
await tap("document.querySelector('main input + button')");
await until("search results", 30, () => js("document.querySelector('main').innerText.includes('তথ্য অধিকার আইন')"));
shot("3-search");
back();
await until("the list after Back from search", 15, () => js(`${rows} > 5 && !document.querySelector("main").innerText.includes("ব্রাউজে ফিরে যান")`));
if (!running()) throw new Error("Back from search closed the app");

await tap("document.querySelector('main button p.font-semibold').closest('button')");
await until("an open law", 30, () => js("document.querySelector('main').lastElementChild.innerText.length > 300 && document.querySelector('main input').offsetParent === null"));
await sleep(1000);
shot("4-law");
await tap("document.querySelector('main .group > button')");
await until("the AI menu", 5, () => js("getComputedStyle(document.querySelector('main .group > div')).opacity === '1'"));
shot("4-law-ai-menu");
back();
await until("the list after Back from a law", 15, () => js("document.querySelector('main input')?.offsetParent !== null"));
if (!running()) throw new Error("Back closed the app");

await tap("document.querySelectorAll('nav.fixed button')[3]");
await until("Settings", 15, () => js("!!document.querySelector('#font-select')"));
shot("5-settings");
console.log("Android app works: download, search, reading, Back and settings");
socket.close();
