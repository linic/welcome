// SPDX-License-Identifier: GPL-2.0-or-later
// SPDX-FileCopyrightText: linic <linic@hotmail.ca>
//
// What this adds to index.html, which can be read without it:
//   the map     names under the PC, and the ones that belong together lit up
//   the answer  one task or one repository at a time, beside the map
//   the search  "/" goes to it, Enter opens the first result
//   Copy        a button on every command
//
// The list of repositories is in index.html, once. This reads it from there.

const one = (selector, inside = document) => inside.querySelector(selector);
const all = (selector, inside = document) => [...inside.querySelectorAll(selector)];

document.documentElement.classList.add("js"); // style.css shows the rest

const map = one("#map");
const answer = one("#answer");
const laptop = one("#screen");
const search = one("#search");
const hits = one("#hits");
const idle = laptop.textContent;

// ---------------------------------------------------------------- the list

const repositories = all(".rows li").map((li) => {
  const text = (selector) => one(selector, li)?.textContent ?? "";
  return {
    id: li.id,
    group: li.parentNode.dataset.group,
    name: text("b"),
    about: text("p"),
    runsOn: text("small"),
    links: one(".go", li).innerHTML,
    uses: (li.dataset.uses ?? "").split(" ").filter(Boolean),
    words: [text("b"), text("p"), text("small"), li.dataset.words].join(" ").toLowerCase(),
  };
});
for (const a of all(".many a")) {
  repositories.push({
    id: a.id,
    group: "pieces",
    name: a.id,
    about: `One of the 20 pieces of a system: ${a.textContent}.`,
    runsOn: "",
    links: `<a href="${a.href}">GitLab</a>`,
    uses: ["core-kit", "core-toolchain"],
    words: `${a.id} piece`,
  });
}
const byId = Object.fromEntries(repositories.map((r) => [r.id, r]));
one("#count").textContent = repositories.length;

// ----------------------------------------------------------------- the map

// On the map a name is short: "gurk", not "gurk-tcz".
const endings = { programs: "-tcz", pieces: "-compilation" };
for (const box of all("[data-chips]", map)) {
  const group = box.dataset.chips;
  for (const r of repositories.filter((r) => r.group === group)) {
    const a = document.createElement("a");
    a.href = `#${r.id}`;
    a.textContent = r.name.replace(new RegExp(`${endings[group]}$`), "");
    box.append(a);
  }
}

function light(ids) {
  map.classList.toggle("lit", ids.length > 0);
  for (const a of all(".st a", map)) {
    const id = a.hash.slice(1);
    const piece = byId[id].group === "pieces" && ids.includes("pieces");
    a.classList.toggle("on", piece || ids.includes(id));
  }
}

// -------------------------------------------------------------- the answer

const show = (article) =>
  all("article", answer).forEach((a) => a.classList.toggle("on", a === article));

// Links to these repositories. Many programs or pieces become one link to
// their part of the list.
function links(ids) {
  const out = [];
  for (const [group, target] of [
    ["pieces", "pieces"],
    ["programs", "all"],
  ]) {
    const some = ids.filter((id) => byId[id]?.group === group);
    if (some.length > 5) {
      out.push(`<a href="#${target}">${some.length} ${group}</a>`);
      ids = ids.filter((id) => !some.includes(id));
    }
  }
  return out
    .concat(ids.map((id) => `<a href="#${id}">${id === "pieces" ? "20 pieces" : id}</a>`))
    .join("");
}

// Opens "do-something" or a repository. Anything else is the start.
function openName(id) {
  all(".tasks a").forEach((a) => a.classList.toggle("on", a.hash === `#${id}`));

  const task = id.startsWith("do-") && document.getElementById(id);
  if (task) {
    light(task.dataset.path.split(" "));
    laptop.textContent = task.dataset.screen;
    show(task);
    return true;
  }

  laptop.textContent = idle;
  const r = byId[id];
  if (!r) {
    light([]);
    show(one("#how"));
    return false;
  }
  const usedBy = repositories.filter((other) => other.uses.includes(id)).map((other) => other.id);
  const facts = (title, ids) => (ids.length ? `<div><b>${title}</b><br>${links(ids)}</div>` : "");
  one("#repo").innerHTML = `
    <h2>${r.name}</h2>
    <p>${r.about}${r.runsOn && ` <span class="sub">(${r.runsOn})</span>`}</p>
    <span class="go">${r.links}</span>
    <div class="facts">${facts("Made with", r.uses)}${facts("Used by", usedBy)}</div>
    <div class="code"><pre>git clone --recurse-submodules ${r.links.match(/href="([^"]+)/)[1]}.git</pre></div>`;
  addCopy(one("#repo .code"));
  light([id, ...r.uses, ...usedBy]);
  show(one("#repo"));
  return true;
}

const smooth = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
function bringIntoView(element) {
  const { top } = element.getBoundingClientRect();
  if (top < 60 || top > innerHeight - 220)
    element.scrollIntoView({ block: "start", behavior: smooth });
}

document.addEventListener("click", (event) => {
  const id = event.target.closest('a[href^="#"]')?.hash.slice(1);
  if (!id || !(id.startsWith("do-") || byId[id])) return; // an ordinary link
  event.preventDefault();
  openName(id);
  history.replaceState(null, "", `#${id}`); // so that the address can be shared
  hits.hidden = true;
  bringIntoView(answer);
});

// The address can name what to open: .../welcome/#gurk-tcz
function openAddress() {
  if (openName(location.hash.slice(1))) answer.scrollIntoView({ block: "nearest" });
}
addEventListener("hashchange", openAddress);
openAddress();

// -------------------------------------------------------------- the search

function showHits() {
  const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
  hits.hidden = words.length === 0;
  if (hits.hidden) return;
  // Every word has to be there. A name that starts with the first word comes
  // first, then one that has it anywhere.
  const rank = (r) => (r.name.startsWith(words[0]) ? 0 : r.name.includes(words[0]) ? 1 : 2);
  const found = repositories
    .filter((r) => words.every((word) => r.words.includes(word)))
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, 9);
  hits.innerHTML =
    found
      .map(
        (r) =>
          `<li><b><a href="#${r.id}">${r.name}</a></b><p>${r.about}</p><span class="go">${r.links}</span></li>`,
      )
      .join("") || '<li class="none">Nothing has those words. Try a shorter one.</li>';
}
search.addEventListener("input", showHits);
search.addEventListener("focus", showHits);
search.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    search.value = "";
    hits.hidden = true;
  } else if (event.key === "Enter") {
    event.preventDefault();
    one(".go a", hits)?.click(); // its GitLab page, or GitHub
  } else if (event.key === "ArrowDown") {
    event.preventDefault();
    one("a", hits)?.focus();
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "/" && event.target !== search) {
    event.preventDefault();
    search.focus();
  }
});
document.addEventListener("pointerdown", (event) => {
  if (!event.target.closest(".find")) hits.hidden = true;
});

// -------------------------------------------------------------------- Copy

function addCopy(box) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Copy";
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(one("pre", box).textContent);
      button.textContent = "Copied";
    } catch {
      button.textContent = "Select it"; // the browser said no
    }
    setTimeout(() => (button.textContent = "Copy"), 1600);
  };
  box.append(button);
}
all(".code")
  .filter((box) => !one("button", box))
  .forEach(addCopy);
