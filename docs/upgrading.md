# Connecting a repository to its kit and to qemu-lab

tcz-kit makes and checks extensions. core-kit puts a core.gz together.
qemu-lab boots things and tests them. None of the three knows the others, so
a repository that wants a kit and a test has two submodules, and a few lines
of its own that connect them.

This guide speaks of both sides, so it can't be in any of the three without
breaking that rule. It needs tcz-kit 0.3.0 or core-kit 0.2.0, or later, and it
also says what to change in a repository that comes from an older kit.

- [A package, `*-tcz`](#a-package)
- [A product: unofficial-microcore, millicore, picocore](#a-product)
- [What each repository needs](#what-each-repository-needs)

## A package

[mozart-tcz](https://gitlab.com/linichotmailca/mozart-tcz) is the worked
example: its Makefile and config.mk are this whole section, applied.

### 1. The submodules

```sh
git -C kit fetch && git -C kit checkout origin/main
git submodule add https://gitlab.com/linichotmailca/qemu-lab.git qemu-lab
```

The commit that you make next records which versions these are, so that a clone
always gets the same ones. For a new repository, the first line is
`git submodule add https://gitlab.com/linichotmailca/tcz-kit.git kit`.

From a kit older than 0.2.6, read "A new kit" in
`kit/docs/writing-a-package.md` as well.

### 2. The Makefile

After `include $(KIT)/tcz.mk`:

```make
# What qemu-lab gets: the folder of extensions that the kit made, their
# names, and what to make before a boot. It also takes the kernel, core.gz
# and official extensions that the kit downloaded, which deps-scan has just
# checked, so that nothing is downloaded twice.
QEMU_EXTENSIONS_DIR = $(OUT_DIR)
QEMU_EXTENSIONS     = $(EXTENSIONS)
QEMU_NEEDS          = check deps-scan tinycore
QEMU_TINYCORE       = $(TC_CACHE)
QEMU_LOCAL_DIRS     = $(LOCAL_DEP_DIRS) $(TCZ_CACHE)
QEMU_VARIABLES      = TCZ_VERSION=$(VERSION)
ifeq ($(wildcard qemu-lab/extensions.mk),)
$(error qemu-lab/ is missing. Fetch it: git submodule update --init)
endif
include qemu-lab/extensions.mk
```

If `config.mk` has `TCZ_CPU = pentium2` or `i586`, tell the emulated
computer too, before the include. The kit doesn't any more:

```make
QEMU_CPU ?= pentium2     # QEMU's name: 486, pentium (for i586), pentium2
```

### 3. config.mk

```make
# What has to pass before a release. Before: always the QEMU test.
RELEASE_TESTS   = test
# What only the test loads, for make deps-scan to look at too.
DEPS_SCAN_EXTRA = $(TEST_DEPS)
# For make host-setup: what qemu-lab needs on the build machine.
HOST_PACKAGES   = qemu-system-x86 e2fsprogs ffmpeg python3
```

Without `RELEASE_TESTS`, plain `make` stops at once and says so. That is on
purpose: a release would otherwise go out untested, and look tested.

A check after the test, such as the sound's, goes in the same list
(`RELEASE_TESTS = test audio-check`), in place of a line like
`test release: audio-check`. Each name has to be `.PHONY`.

### 4. What has another name

These find every place to change:

```sh
git grep -nE 'test-tools/xkeys|xkeys\.c|wav-check|WAV_CHECK|bin/tcz-qemu|bin/tcz-video'
git grep -nE 'QEMU_RECORD|qemu-artifacts|qemu-audio\.wav|qemu-serial|qemu-frames|TC_BOOT_SOURCES'
```

| Before | Now |
|---|---|
| `$(TCZ_KIT)/bin/tcz-wav-check` | `$(QEMU_HEARD)` |
| `$(TCZ_KIT)/bin/tcz-qemu` | `qemu-lab/boot/qemu.sh`, with other arguments: its first lines |
| `tcz-qemu-peers`, `tcz-video` | `qemu-lab/boot/peers.sh`, `qemu-lab/film/film.sh` |
| `kit/test-tools/xkeys.c`, compiled by you | `TEST_XKEYS = yes` (5) |
| `build/qemu-artifacts/` | `build/qemu-test/artifacts/` |
| `build/qemu-serial.log` | `build/qemu-test/serial.log` |
| `build/qemu-audio.wav` | `build/qemu-test/audio.wav`, as before `$(QEMU_AUDIO_WAV)` |
| `build/qemu-frames/` | `build/qemu-test/film/` |
| `QEMU_RECORD=yes` | `make qemu-video` |
| `QEMU_RECORD_START`, `QEMU_RECORD_FPS` | `QEMU_VIDEO_START`, `QEMU_VIDEO_FPS` |

The same as before: the targets `qemu-test`, `qemu-test-alone`,
`qemu-test-peers`, `qemu-boot`, `qemu-video`, `qemu-video-peers`,
`qemu-shell` and `test`; every `TEST_*` and `PEERS_*` setting; `QEMU_RAM`,
`QEMU_TIMEOUT`, `QEMU_NETWORK`, `QEMU_BOOTCODES`, `QEMU_EXTRA`,
`QEMU_AUDIO`, `QEMU_VIDEO_END`, `QEMU_VIDEO_CROP`. In the guest,
`/mnt/sda/tcz-x.sh`, `tcz-keys.sh`, `tcz-peers.sh`, their `tcz_...` functions
and the `TCZ_...` variables. So the scripts in `test/` run unchanged.

New: a film has its sound, and `QEMU_VIDEO_SOUNDS = 1` warns when a slow
guest broke one sound into pieces.

### 5. xkeys

xkeys runs in the guest, and sends keys and clicks to a window of X. Packages
compiled it from the kit's source, each in its own image. Now the lab does,
once, in Tiny Core:

```make
TEST_XKEYS = yes
```

Then take out:

- **Dockerfile:** the `COPY` of `xkeys.c`, and `libX11-dev` if only xkeys
  needed it;
- **.dockerignore:** the line `!kit/test-tools/xkeys.c`;
- **tools/compile.sh:** the `gcc` line, and `strip` if there is one;
- **Makefile:** `xkeys.c` where it's a prerequisite, and `test-tools/xkeys`
  where it's a target;
- **config.mk:** `.../test-tools/xkeys` in `TEST_FILES`.

The test finds it where it was, beside `test/run.sh`. The image changes, so
the program is compiled again: compare its md5 with the last release's.
A small X program of your own for the test can stay in your image, or be
built the same way: `qemu-lab/keys/build.sh FILE.c`.

### 6. Check

```sh
make check        # the same .tcz md5 as before, or a reason why not
make test
make              # the whole release
```

Then the README: its folder list (`qemu-lab/`), what `make host-setup`
installs, and any path of the table above. `REUSE.toml` needs nothing:
submodules aren't read.

## A product

[unofficial-microcore](https://gitlab.com/linichotmailca/unofficial-microcore)
is the worked example.

```sh
git -C kit fetch && git -C kit checkout origin/main
git submodule add https://gitlab.com/linichotmailca/qemu-lab.git qemu-lab
```

In the Makefile, after `include kit/product.mk`:

```make
# What qemu-lab gets: the folder with the kernel and core.gz, and what fills
# it.
QEMU_SYSTEM = $(BOOTABLE_DIR)
QEMU_NEEDS  = bootable
ifeq ($(wildcard qemu-lab/core.mk),)
$(error qemu-lab/ is missing. Fetch it: git submodule update --init)
endif
include qemu-lab/core.mk
```

In config.mk:

```make
RELEASE_TESTS = boot
```

| Before | Now |
|---|---|
| `kit/smoke/run.sh` | `qemu-lab/probes/core/core.guest.sh` |
| `kit/bin/core-boot-log`, `core-boot-nfs` | part of `make boot`; `qemu-lab/probes/nfs/nfs.sh` |
| `kit/docs/ganesha.conf` | `qemu-lab/probes/nfs/ganesha.conf` |
| `build/serial.log`, `build/artifacts/` | `build/qemu-boot/serial.log`, `build/qemu-boot/artifacts/` |
| `build/boot.gz` | `build/boot/core.gz`, with `build/boot/vmlinuz` |
| `NFS_VERSIONS` is `3 4` | `3`; a product whose busybox mounts NFSv4 sets `3 4` |

The same as before: `make boot`, `make boot-nfs`, `CHECKS`
(`test/checks.sh`, with `check` and `$here`), `BOOT_LOG`
(`test/boot-log.txt`), `BOOT_FILES`, `SMOKE_SKIP`, `LINUX`, `QEMU_CPU`,
`QEMU_RAM`, `QEMU_TIMEOUT`, `NFS_DIR`, and `make boot
OUT_DIR=build/split-test`. New: `make boot-shell`.

The pieces, `*-compilation`, need nothing.

## What each repository needs

Packages, on top of steps 1 to 3:

| Repository | Also |
|---|---|
| tidepool, crispy-doom, vanilla-conquer | xkeys (5) |
| tidepool | `RELEASE_TESTS = test audio-check`; its own `tools/check-audio.sh` stays |
| gh, glab | `QEMU_CPU ?= pentium2` (2) |
| kernel-modules | `mirror-test`, below; `RELEASE_TESTS = test mirror-test`. `TC_BOOT_SOURCES` still works, through `QEMU_TINYCORE` |
| gurk, poppler, rust, xournalpp | only comments and READMEs name `build/qemu-artifacts/` |
| chawan, git, pcre2, protoc, ripgrep, sdl2, vidpub, tcz-pointer-fetch, pointer-mirrors | nothing more |

kernel-modules-tcz's `mirror-test` calls the kit's `tcz-qemu`. On qemu-lab
that is:

```make
CPU=$(QEMU_CPU) RAM=$(QEMU_RAM) TIMEOUT=$(QEMU_TIMEOUT) \
  qemu-lab/boot/qemu.sh -m 486 -n dhcp -d $(MIRROR_TEST_DIR) \
  $(TC_CACHE)/vmlinuz $(TC_CACHE)/core.gz $(MIRROR_TEST_DIR)/disk
```

Products:

| Repository | Also |
|---|---|
| unofficial-microcore | done, as the example. `NFS_VERSIONS = 3 4` |
| millicore | `NFS_VERSIONS = 3 4`; `test/checks.sh`, `test/boot-log.txt`, README and CLAUDE.md name the old paths |
| picocore | README names the old paths |

tcz-pointer-mirror has no kit, but its `make video` takes `bin/tcz-qemu`,
`bin/tcz-video` and `guest/` from a clone of tcz-kit beside it. tcz-kit 0.3.0
has none of them. Give it a clone of the version before
(`git worktree add ../tcz-kit-0.2 2bc7c98` in tcz-kit, then
`make video KIT_DIR=../tcz-kit-0.2`), or write its script again on
`qemu-lab/boot/qemu.sh` and `qemu-lab/film/film.sh`.

tcl-core-560z has a boot script of its own, and changes nothing.
