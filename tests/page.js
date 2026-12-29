// SPDX-License-Identifier: GPL-2.0-or-later
// SPDX-FileCopyrightText: linic <linic@hotmail.ca>
//
// Checks site/ without a network and without a browser: jsdom reads the page
// and runs its script. It can't see, so it says nothing about the layout.
//
// usage: node tests/page.js      (Debian: apt install nodejs node-jsdom)

const fs = require("fs");
const path = require("path");

let JSDOM;
try {
  ({ JSDOM } = require("jsdom"));
} catch (error) {
  if (error.code !== "MODULE_NOT_FOUND") throw error;
  console.error("page.js: no jsdom: sudo apt install node-jsdom");
  console.error("With a node that isn't Debian's, also: NODE_PATH=/usr/share/nodejs make check");
  process.exit(1);
}

const top = path.join(__dirname, "..");
const read = (name) => fs.readFileSync(path.join(top, name), "utf8");
const html = read("site/index.html");
const script = read("site/script.js");

let failed = 0;
function check(what, wrong) {
  // wrong: a list of what isn't right, empty when all is well.
  console.log(`${wrong.length ? "FAILED" : "ok"}: ${what}`);
  wrong.forEach((w) => console.log(`    ${w}`));
  if (wrong.length) failed = 1;
}

// ------------------------------------------------ the page, before its script
{
  const page = new JSDOM(html).window.document;
  const all = (selector) => [...page.querySelectorAll(selector)];
  const ids = all("[id]").map((e) => e.id);
  const pieces = all(".many a").map((a) => a.id);
  const names = [...all(".rows li").map((li) => li.id), ...pieces, "pieces"];

  check(`${ids.length} ids, each one once`, ids.filter((id, i) => ids.indexOf(id) !== i));
  check(
    "every link inside the page leads somewhere",
    all('a[href^="#"]').map((a) => a.hash.slice(1)).filter((id) => !ids.includes(id)),
  );
  check(
    "data-uses and data-path only name repositories of the list",
    [...all("[data-uses]").map((e) => e.dataset.uses), ...all("[data-path]").map((e) => e.dataset.path)]
      .flatMap((s) => s.split(" "))
      .filter((name) => !names.includes(name)),
  );
  check(
    "every repository has its id, a sentence, and links to itself",
    all(".rows li")
      .filter((li) => {
        const name = li.querySelector("b")?.textContent;
        const links = [...li.querySelectorAll("a")];
        return !(
          (li.id === name || li.id === `old-${name}`) &&
          li.querySelector("p")?.textContent.endsWith(".") &&
          li.querySelector(".go a") &&
          links.every((a) => a.href.endsWith(`/${name}`))
        );
      })
      .map((li) => li.id || li.textContent.trim()),
  );
  check(
    "the page loads its own files only, and they are there",
    all("link[href], script[src], img[src]")
      .map((e) => e.getAttribute("href") ?? e.getAttribute("src"))
      .concat([...read("site/style.css").matchAll(/url\(([^)]*)\)/g)].map((m) => m[1].replace(/"/g, "")))
      .filter((file) => !fs.existsSync(path.join(top, "site", file))),
  );
  // The first thing in the page, before any command.
  const notice = page.querySelector("main > :first-child#notice");
  check(
    "the page starts with the notice: unofficial, the official site, LLMs",
    [/not the official/, /LLM/, /mistakes/, /security holes/]
      .filter((words) => !words.test(notice?.textContent))
      .map(String)
      .concat(notice?.querySelector('a[href="http://www.tinycorelinux.net/"]') ? [] : ["no link to the official site"]),
  );
  // The guide is on the page, short, and in docs/, whole. A command that is
  // changed in one has to change in the other.
  const guide = read("docs/upgrading.md");
  check(
    "every command of the page's guide is in docs/upgrading.md",
    all("#upgrade pre").map((e) => e.textContent.trim()).filter((s) => !guide.includes(`\n${s}\n`)),
  );
}

// ------------------------------------------------- the page, with its script
function start(address) {
  const errors = [];
  const window = new JSDOM(html, {
    url: `https://welcome.test/${address}`,
    runScripts: "outside-only",
    beforeParse(window) {
      // What jsdom lacks, or can't do without a layout.
      window.matchMedia = () => ({ matches: false });
      window.HTMLElement.prototype.scrollIntoView = () => {};
      window.addEventListener("error", (event) => errors.push(event.message));
    },
  }).window;
  window.eval(script);
  const document = window.document;
  return {
    errors,
    window,
    all: (selector) => [...document.querySelectorAll(selector)],
    title: () => document.querySelector("#answer article.on h2")?.textContent,
    lit: () => [...document.querySelectorAll(".st a.on")].length,
    type(text) {
      const search = document.querySelector("#search");
      search.value = text;
      search.dispatchEvent(new window.Event("input"));
      return [...document.querySelectorAll("#hits li b")].map((b) => b.textContent);
    },
  };
}
{
  const page = start("");
  check("it starts with how to read the picture", page.title() === "How to read the picture" ? [] : [page.title()]);
  check(
    "each thing to do opens its own answer and lights the map",
    page.all(".tasks a").filter((a) => (a.click(), page.title() !== a.textContent || !page.lit())).map(String),
  );
  check(
    "each name on the map opens that repository, with a clone command",
    page
      .all(".st a")
      .filter((a) => {
        a.click();
        const command = page.all("#repo pre")[0]?.textContent ?? "";
        return a.hash !== `#${page.title()}` || !command.includes(`/${page.title()}.git`) || !page.lit();
      })
      .map(String),
  );
  const count = page.all(".rows li, .many a").length;
  check(`the title counts ${count} repositories`, page.all("#count")[0].textContent === `${count}` ? [] : ["it doesn't"]);
  check(
    "the search finds by name, by what it's for, and says when there is nothing",
    [["gurk", "gurk-tcz"], ["signal", "gurk-tcz"], ["GAME doom", "crispy-doom-tcz"], ["busybox", "busybox-compilation"], ["zzz", undefined]]
      .filter(([words, first]) => page.type(words)[0] !== first)
      .map(([words, first]) => `${words}: ${page.type(words)[0]}, not ${first}`),
  );
  check("a Copy button on every command", page.all(".code").filter((box) => box.querySelectorAll("button").length !== 1).map(String));
  const direct = start("#millicore");
  check("an address with #millicore opens it", direct.title() === "millicore" ? [] : [direct.title()]);
  check("the script made no error", [...page.errors, ...direct.errors]);
}
process.exit(failed);
