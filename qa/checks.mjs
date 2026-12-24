// The same walk through the app for every desktop platform.
// `js` evaluates one expression in the page, `shot` saves a screenshot.

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const has = (text) => `document.querySelector("#root").innerText.includes(${JSON.stringify(text)})`;
const all = (name) => `[...document.querySelectorAll('[data-test="${name}"]')].filter((e) => e.offsetParent)`;
const click = (name) => `${all(name)}[0].click()`;
const listShown = `${all("law")}.length > 5`;
const lawText = `document.querySelector('[data-test="law-text"]')`;
const leftovers = String.raw`/\d\\[.)]|\]\(\/laws|^#+ /m`;
const darkEnglish = `document.documentElement.classList.contains("dark") && document.documentElement.lang === "en"`;

export async function checkApp({ js, shot }) {
  async function until(what, seconds, expression) {
    for (let i = 0; i < seconds * 2; i++) {
      if (await js(expression).catch(() => false)) return console.log(`ok  ${what}`);
      await sleep(500);
    }
    await shot("failed").catch(() => {});
    throw new Error(`Timed out waiting for: ${what}`);
  }
  async function search(text) {
    await js(`(() => {
      const input = document.querySelector('[data-test="search-input"]');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, ${JSON.stringify(text)});
      input.dispatchEvent(new Event("input", { bubbles: true }));
    })()`);
    await sleep(300);
    await js(click("search-button"));
  }

  // First launch, or a database that is already there
  await until("a screen", 60, `${all("download")}.length > 0 || ${listShown}`);
  if (!(await js(listShown))) {
    await shot("1-first-launch");
    await js(click("download"));
    await until("first download finishes", 420, `${all("continue")}.length > 0`);
    await js(click("continue"));
  } else if (process.env.EXPECT_UPDATE) {
    await until("an old database is offered an update", 30, has("আইনের নতুন ডাটাবেস এসেছে"));
    await shot("1-update-offered");
    await js(`document.querySelector('[role="status"] .btn:not(.btn-primary)').click()`);
  }
  await until("list of laws", 30, listShown);
  await shot("2-home");
  await until("page fits the window", 5, "document.documentElement.scrollWidth <= innerWidth");
  await until("Bangla font is loaded", 15, `document.fonts.check('16px "Kalpurush"', "আইন")`);

  await search("তথ্য অধিকার");
  await until("Bangla search", 20, has("তথ্য অধিকার আইন, ২০০৯"));
  await search("punishment for theft");
  await until("English search", 20, has("Penal Code"));
  await until("no leftover markup in the results", 5, `!${leftovers}.test(document.querySelector("main").innerText)`);
  await shot("3-search");
  const penalCode = `${all("result")}.find((r) => r.innerText.includes("Penal Code"))`;
  await js(`(window.wanted = ${penalCode}.querySelector("span").innerText)`);
  await js(`${penalCode}.click()`);
  await until("Penal Code opens", 30, `${lawText}?.querySelectorAll("section").length > 400`);
  await until("it opens at the section that was found", 10, `(() => {
    const heading = [...${lawText}.querySelectorAll("h2")].find((h) => h.innerText === wanted);
    const top = heading.getBoundingClientRect().top;
    return top > -5 && top < innerHeight / 2;
  })()`);
  await shot("4-law-section");
  await until("no leftover markup in the text", 5, `!${leftovers}.test(${lawText}.textContent)`);
  await js("history.back()");
  await until("Back returns to the search", 10, `${all("result")}.length > 0`);
  await js("history.back()");
  await until("Back closes the search", 10, listShown);

  for (const name of ["volume", "year"]) {
    await js(click(`tab-${name}`));
    await until(`${name} list`, 15, `${all(name)}.length > 20`);
    await js(click(name));
    await until(`laws of one ${name}`, 15, `${all("law")}.length > 0`);
    await js("history.back()");
    await until(`Back returns to the ${name} list`, 15, `${all(name)}.length > 20`);
  }

  await js(click("tab-chronological"));
  await until("list again", 15, listShown);
  await js(click("law"));
  await until("a law opens", 30, `${lawText}?.textContent.length > 300`);
  await sleep(500);
  await shot("4-law");
  await js("history.back()");
  await until("Back closes the law", 10, listShown);

  await js(click("nav-settings"));
  await until("settings", 10, `!!document.querySelector("#font-select")`);
  await js(click("size-large"));
  await until("larger text", 5, `getComputedStyle(document.documentElement).getPropertyValue("--reading-size").trim() === "21px"`);
  await js(click("size-normal"));
  await js(click("update"));
  if (process.env.EXPECT_UPDATE) {
    await until("download progress", 60, `${all("progress")}.length > 0`);
    await until("database updated", 420, has("ডাটাবেস সফলভাবে আপডেট হয়েছে"));
    await js(click("update"));
  }
  await until("database is up to date", 60, has("আপনার কাছে সর্বশেষ ডাটাবেসই আছে"));
  await until("MCP instructions", 5, has("claude mcp add --transport http laws-of-bangladesh https://laws.sayed.app/mcp"));
  await shot("5-settings");
  await js(click("nav-about"));
  await until("About page", 10, `${has("Abu Sayed")} && ${has("sayed.app")} && !document.querySelector("main img")`);
  await shot("5-about");

  if (!(await js(`document.documentElement.classList.contains("dark")`))) await js(click("nav-theme"));
  await js(click("nav-language"));
  await until("dark theme and English", 10, darkEnglish);
  await sleep(1000); // colours fade over
  await shot("6-dark-english");
}

/** After closing and reopening: no second download, and the choices are remembered. */
export async function checkRestart({ js }, { remembers }) {
  for (let i = 0; i < 60 && !(await js(listShown).catch(() => false)); i++) await sleep(500);
  if (!(await js(listShown))) throw new Error("The list is not shown after a restart");
  if (remembers && !(await js(darkEnglish))) throw new Error("Theme or language was forgotten after a restart");
  console.log("ok  opens straight to the list after a restart");
}
