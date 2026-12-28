# SPDX-License-Identifier: GPL-2.0-or-later
# SPDX-FileCopyrightText: linic <linic@hotmail.ca>
#
# Nothing is built: site/ is the site. To look at it, open site/index.html
# in a browser.

include config.mk

.PHONY: check hosts push

# The page and its script, on this computer. Needs nodejs and node-jsdom.
check:
	node tests/page.js

# Is every link of the page public, and every public repository on the page?
# Needs nodejs and a network.
hosts:
	node tests/hosts.js

# The branch to PROJECT_URL and GITHUB_URL, each then asked whether it has
# it. CREATE=yes makes a project that isn't there, public.
push: check
	tools/push.sh $(if $(filter yes,$(CREATE)),--create) $(PROJECT_URL) $(GITHUB_URL)
