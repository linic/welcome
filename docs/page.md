# How the page works

`site/index.html` is the whole text. It can be read as it is, in lynx or with
JavaScript off: the things to do with their commands, the words, every
repository with its links, and the guide. `script.js` adds what moves:

```
 index.html                          script.js makes from it
 ----------                          -----------------------
 <li id="gurk-tcz"                   the name "gurk" on the map
     data-uses="tcz-kit rust-i486">  what lights up with it, and
   Signal, in a terminal.            "Made with" and "Used by"
   GitLab  GitHub                    a result of the search

 <article id="do-boot"               an answer beside the map
     data-path="millicore ...">      the names that light up
     data-screen="...">              what the laptop's screen shows
```

An address can name what to open: `#gurk-tcz`, or `#do-boot`.

## Add a repository

1. In `site/index.html`, copy an `<li>` in the right part of the directory, and
   change its id, links, sentence and `<small>`. The comment above the
   directory says what each part is for. The map, the search and the count
   follow by themselves.
2. If other repositories are made with it, add its name to their `data-uses`.
3. `make check`, then `make hosts`.

`make hosts` lists what is public in the two accounts, so it also finds a
repository that nobody added. One that stays out on purpose goes in
`tests/not-listed`, with the reason.

A piece of the system is a link in the list of pieces instead.

When a repository gets qemu-lab as a submodule, `qemu-lab` goes in its
`data-uses`.

## Add something to do

A link in `<nav class="tasks">`, and an `<article id="do-...">` with the same
title. `data-path` names what lights up. Try every command before it goes in.

## The guide

`docs/upgrading.md` is the whole one, and the page has the steps that every
repository needs. `make check` compares their commands, so a change to one
that is missing in the other is found.

## Choices

- **The notice comes first.** It says that this isn't the official project,
  where that one is, and that LLMs wrote much of what is here. A visitor
  should know this before a command, so it is above everything, and
  `make check` fails without it.
- **One list.** The map, the search and "Used by" are made from the directory.
  With a second list, one of them would be out of date sooner or later.
- **No generator.** The files that you read are the files that are served.
  A generator would save some typing, and every reader would have to learn it
  first.
- **Three files, not one.** Each one has its own language, and a page for other
  repositories can start from the same `style.css` and `script.js`.
- **Nothing from other sites.** No font, script or counter: the page can't
  break with them, nobody is followed, and a saved copy works.
- **The script is an ordinary one, not a module.** A browser doesn't load a
  module from a file, and the page should open from a clone.
- **32-bit only.** The two kits make 32-bit programs and systems. A 64-bit
  system has other kits and another map, so it gets a page of its own.
- **The checks use jsdom.** It runs the real script, and Debian has a package.
  It has no layout, so look at the page in a browser too: wide, narrow, and
  dark.
