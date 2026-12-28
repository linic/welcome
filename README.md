# welcome

The way in to linic's [Tiny Core Linux](http://tinycorelinux.net/)
repositories for 32-bit PCs, from the 486 up: one page with a map of how they
connect, what you can do with them, and a way to find each one.

The page is on [GitLab Pages](https://linichotmailca.gitlab.io/welcome/) and
on [GitHub Pages](https://linic.github.io/welcome/). Both serve the same files.

## What is here

| | |
|---|---|
| `site/` | the page: `index.html`, `style.css`, `script.js`, a font and an icon |
| [`docs/upgrading.md`](docs/upgrading.md) | how a package or a system is connected to its kit and to qemu-lab |
| [`docs/page.md`](docs/page.md) | how the page works, how to add a repository, and the choices behind it |
| [`docs/publishing.md`](docs/publishing.md) | how it gets to both hosts |
| `tests/`, `tools/` | the checks, and the push to both hosts |

Nothing is built. Clone it and open `site/index.html` in a browser.

## Commands

```sh
sudo apt install nodejs node-jsdom    # once, for the checks
make check                            # the page and its script
make hosts                            # is every link public, and nothing missing?
make push                             # to GitLab and GitHub
```

## Licence

GPL-2.0-or-later. The font is Archivo, under the SIL Open Font License 1.1.
