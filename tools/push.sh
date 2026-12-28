#!/bin/sh
# SPDX-License-Identifier: GPL-2.0-or-later
# SPDX-FileCopyrightText: 2026 linic <linic@hotmail.ca>
#
# Push this branch to several hosts, then ask each one what it has.
#
# usage: tools/push.sh [--create] URL...
#   URL       https://HOST/OWNER/NAME, without .git
#   --create  make a project that isn't there, public and empty, with glab
#             (gitlab.com) or gh (github.com), which have to be signed in
#
# Git sends over SSH where glab or gh is set up for it (their git_protocol
# setting), and over HTTPS otherwise. Your remotes stay as they are, and
# nothing is ever forced. Without --create, an address where nothing answers
# is an error, since it's more likely a typing mistake than a new project.
#
# The status is 1 if one of the hosts doesn't end up with this commit.

set -eu
die() { echo "push.sh: $*" >&2; exit 1; }
create=no
if [ "${1:-}" = --create ]; then create=yes; shift; fi
[ $# -gt 0 ] || die "usage: tools/push.sh [--create] URL..."
branch=$(git symbolic-ref --quiet --short HEAD) || die "this isn't a branch: git switch main"
head=$(git rev-parse HEAD)

# The program for a host, and the address that git pushes to.
tool_of() { case $1 in *gitlab*) echo glab ;; *) echo gh ;; esac; }
address_of() {
	path=${1#https://}
	protocol=$("$(tool_of "$1")" config get git_protocol --host "${path%%/*}" 2> /dev/null < /dev/null || true)
	if [ "$protocol" = ssh ]; then echo "git@${path%%/*}:${path#*/}.git"; else echo "$1.git"; fi
}

# First look at all of them, so that a mistake in one stops everything.
for url; do
	git ls-remote "$(address_of "$url")" > /dev/null 2>&1 && continue
	[ "$create" = yes ] || die "$url doesn't answer. If it's right, --create (make push CREATE=yes) makes it, public"
done
status=0
for url; do
	address=$(address_of "$url")
	if ! git ls-remote "$address" > /dev/null 2>&1; then
		echo "push.sh: making $url, public"
		case $(tool_of "$url") in
		glab) glab repo create "$url" --public --defaultBranch "$branch" < /dev/null || { status=1; continue; } ;;
		gh) gh repo create "${url#https://}" --public < /dev/null || { status=1; continue; } ;;
		esac
	fi
	git push "$address" "$branch" || status=1
	there=$(git ls-remote "$address" "refs/heads/$branch" | cut -f 1)
	if [ "$there" = "$head" ]; then
		echo "ok: $url has $branch at $head"
	else
		echo "FAILED: $url has $branch at ${there:-no commit}, not at $head" >&2
		status=1
	fi
done
exit "$status"
