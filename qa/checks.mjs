// The same walk through the app for every desktop platform.
// `js` evaluates one expression in the page, `shot` saves a screenshot.

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const has = (text) => `document.querySelector("#root").innerText.includes(${JSON.stringify(text)})`;
const rows = `document.querySelectorAll("main button p.font-semibold").length`;
const listShown = `${rows} > 5 && document.querySelector("main input").offsetParent !== null`;
const darkEnglish = `document.documentElement.classList.contains("dark") && document.documentElement.lang === "en"`;
const click = (element) => `(${element}).click()`;
const button = (text) =>
  `[...document.querySelectorAll("button")].find((b) => b.offsetParent && b.innerText.includes(${JSON.stringify(text)}))`;
const sidebar = (index) => `document.querySelectorAll("aside nav button")[${index}]`;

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
      const input = document.querySelector("main input");
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, ${JSON.stringify(text)});
      input.dispatchEvent(new Event("input", { bubbles: true }));
    })()`);
    await sleep(300);
    await js(click(`document.querySelector("main input + button")`));
  }

  // First launch, or a database that is already there
  await until("a screen", 60, `!!document.querySelector(".max-w-md button") || ${rows} > 5`);
  if (await js(`${rows} === 0`)) {
    await shot("1-first-launch");
    await js(click(`document.querySelector(".max-w-md button")`));
    await until("first download finishes", 420, `!!document.querySelector(".bg-green-100")`);
    await js(click(`document.querySelector(".bg-green-100").closest(".text-center").querySelector("button")`));
  } else if (process.env.EXPECT_UPDATE) {
    await until("an old database is offered an update", 30, has("একটি নতুন ডাটাবেস পাওয়া যাচ্ছে"));
    await shot("1-update-offered");
  }
  await until("list of laws", 30, listShown);
  await shot("2-home");
  await until("page fits the window", 5, "document.documentElement.scrollWidth <= innerWidth");
  await until("Bangla font is loaded", 15, `document.fonts.check('16px "Kalpurush"', "আইন")`);

  await search("তথ্য অধিকার");
  await until("Bangla search", 20, has("তথ্য অধিকার আইন, ২০০৯"));
  await search("punishment for theft");
  await until("English search", 20, has("Penal Code"));
  await shot("3-search");
  await until("no leftover markup in the results", 5, String.raw`!/\\[.)]|\]\(\/laws/.test(document.querySelector("main").innerText)`);
  await js(click(`[...document.querySelectorAll("main button")].find((b) => b.offsetParent && b.innerText.includes("Penal Code"))`));
  await until("Penal Code opens", 30, `document.querySelector("main").lastElementChild.innerText.length > 100000`);
  await until("no leftover markup in the text", 5, String.raw`!/\d\\[.)]|^#+ /m.test(document.querySelector("main").lastElementChild.innerText)`);
  await js("history.back()");
  await until("Back returns to the search", 10, has("ব্রাউজে ফিরে যান"));
  await js("history.back()");
  await until("Back closes the search", 10, `${listShown} && !${has("ব্রাউজে ফিরে যান")}`);

  for (const [name, tab] of [["volume", "ভলিউম"], ["year", "বছর"]]) {
    await js(click(button(tab)));
    await until(`${name} grid`, 15, `document.querySelectorAll("main .grid button").length > 20`);
    await js(click(`document.querySelector("main .grid button")`));
    await until(`laws of one ${name}`, 15, `${rows} > 0`);
    await js("history.back()");
    await until(`Back returns to the ${name} grid`, 15, `document.querySelectorAll("main .grid button").length > 20`);
  }

  await js(click(sidebar(0)));
  await js(click(button("সকল আইন")));
  await until("list again", 15, listShown);
  await js(click(`document.querySelector("main button p.font-semibold").closest("button")`));
  await until("a law opens", 30, `document.querySelector("main").lastElementChild.innerText.length > 300`);
  await sleep(500);
  await shot("4-law");
  await js("history.back()");
  await until("Back closes the law", 10, listShown);

  await js(click(sidebar(1)));
  await until("settings", 10, `!!document.querySelector("#font-select")`);
  await js(click(button("আপডেটের জন্য চেক করুন")));
  if (process.env.EXPECT_UPDATE) {
    await until("download progress", 60, has("আইন ডাটাবেস ডাউনলোড হচ্ছে"));
    await until("database updated", 420, has("ডাটাবেস সফলভাবে আপডেট হয়েছে"));
    await js(click(button("আপডেটের জন্য চেক করুন")));
  }
  await until("database is up to date", 60, has("আপনার কাছে সর্বশেষ ডাটাবেসই আছে"));
  await until("MCP instructions", 5, has("claude mcp add --transport http laws-of-bangladesh https://laws.sayed.app/mcp"));
  await shot("5-settings");
  await js(click(sidebar(2)));
  await until("About page", 10, `${has("Abu Sayed")} && ${has("sayed.app")} && !document.querySelector("main img")`);
  await shot("5-about");
  await js(click(sidebar(1)));

  await js(click(`document.querySelectorAll("aside .border-t button")[1]`));
  await js(click(`document.querySelectorAll("aside .border-t button")[0]`));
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
