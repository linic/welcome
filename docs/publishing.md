# Publishing

GitLab and GitHub get the same commits, and each serves `site/` itself. If one
is down, the other has everything.

## The first time

The page links to the repositories, so they have to be public first.
`make hosts` names the ones that aren't, and this repository among them, until
it is pushed.

```sh
make push CREATE=yes      # makes both projects, public, with glab and gh
```

Then one setting on each host:

- **GitLab:** Deploy > Pages, turn off "Use unique domain". The address is then
  `https://linichotmailca.gitlab.io/welcome/`. With a unique domain, GitLab
  puts letters of its own in it.
- **GitHub:** Settings > Pages > Source: "GitHub Actions". The first run of the
  workflow fails, because it comes before this setting. Start it again:
  Actions > Pages > Run workflow.

`make hosts` passes once both sites answer.

## After that

```sh
make check
make hosts
git commit
make push
```

Both sites change a minute or two later, when something in `site/` did.
