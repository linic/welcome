// SPDX-License-Identifier: GPL-2.0-or-later
// SPDX-FileCopyrightText: linic <linic@hotmail.ca>
//
// Compares the page with what GitLab and GitHub show to everyone:
//   - every repository the page links to is there, and public
//   - every public repository of the two accounts is on the page, unless
//     tests/not-listed names it
//   - the page's other links answer
//
// usage: node tests/hosts.js      (needs a network, nothing else)

const fs = require("fs");
const path = require("path");
const read = (name) => fs.readFileSync(path.join(__dirname, name), "utf8");

const accounts = [
  {
    web: "https://gitlab.com/linichotmailca/",
    list: "https://gitlab.com/api/v4/users/linichotmailca/projects?simple=true&per_page=100",
    name: (project) => project.path,
  },
  {
    web: "https://github.com/linic/",
    list: "https://api.github.com/users/linic/repos?per_page=100",
    name: (repository) => repository.name,
  },
];
const notListed = read("not-listed").split("\n").map((line) => line.replace(/\s*#.*/, "")).filter(Boolean);
const links = [...new Set([...read("../site/index.html").matchAll(/href="(https?:[^"#]*)/g)].map((m) => m[1]))];

let failures = 0;
function fail(text) {
  console.log(`FAILED: ${text}`);
  failures++;
}

// A host that is asked too often says 429 for a while.
async function ask(url, options) {
  for (let tries = 1; ; tries++) {
    const answer = await fetch(url, options);
    if (answer.status !== 429 || tries === 3) return answer;
    console.log(`${new URL(url).host} wants fewer questions: waiting 30 seconds`);
    await new Promise((resolve) => setTimeout(resolve, 30000));
  }
}

async function publicNames({ list, name }) {
  const names = [];
  for (let page = 1; ; page++) {
    const answer = await ask(`${list}&page=${page}`, { headers: { "User-Agent": "welcome-check" } });
    if (!answer.ok) throw new Error(`${new URL(list).host} answered ${answer.status}`);
    const some = await answer.json();
    names.push(...some.map(name));
    if (some.length < 100) return names;
  }
}

async function main() {
  const others = new Set(links);
  for (const account of accounts) {
    const ours = links.filter((l) => l.startsWith(account.web)).map((l) => l.slice(account.web.length));
    const repositories = ours.filter((name) => !name.includes("/"));
    repositories.forEach((name) => others.delete(account.web + name));
    let there;
    try {
      there = await publicNames(account);
    } catch (error) {
      fail(`can't list ${account.web}: ${error.message}`);
      continue;
    }
    const before = failures;
    for (const name of repositories) if (!there.includes(name)) fail(`${account.web}${name} is on the page, and isn't public`);
    for (const name of there) {
      if (!repositories.includes(name) && !notListed.includes(name)) fail(`${account.web}${name} is public, and isn't on the page`);
    }
    if (failures === before) console.log(`ok: ${account.web} and the page have the same ${repositories.length} repositories`);
  }
  for (const link of others) {
    // A page that isn't public sends to a sign-in page instead of answering.
    const answer = await ask(link, { redirect: "manual" }).catch((error) => ({ status: error.message }));
    if (answer.status === 200) console.log(`ok: ${link}`);
    else fail(`${link} answered ${answer.status}`);
  }
  process.exitCode = failures ? 1 : 0;
}
main();
