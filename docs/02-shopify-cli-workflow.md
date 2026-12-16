# Shopify CLI Workflow

Shopify CLI is the command-line tool for building themes locally: it serves a live preview of your local files against real store data, pushes and pulls themes, runs Theme Check and packages a theme for upload. This chapter covers a day-to-day workflow that keeps code in Git, keeps merchant edits safe and avoids accidental changes to the live theme.

[Back to the handbook](../README.md#chapters) | Previous: [Online Store 2.0 and Theme Structure](01-online-store-2-0-and-theme-structure.md) | Next: [Liquid Essentials](03-liquid-essentials.md)

## Contents

- [Install and log in](#install-and-log-in)
- [Start a theme](#start-a-theme)
- [Local development with theme dev](#local-development-with-theme-dev)
- [Push, list, share and publish](#push-list-share-and-publish)
- [Pulling merchant changes](#pulling-merchant-changes)
- [Selecting files with only and ignore](#selecting-files-with-only-and-ignore)
- [Theme Check and packaging](#theme-check-and-packaging)
- [GitHub integration](#github-integration)
- [Deploying from CI](#deploying-from-ci)
- [Checklist](#checklist)

## Install and log in

Shopify CLI is a Node.js package. Install it globally with npm (or with Homebrew on macOS):

```bash
npm install -g @shopify/cli@latest
shopify version
```

Theme commands need a store. Pass it with `--store` (the `.myshopify.com` domain, the subdomain alone also works) the first time; the CLI opens a browser to log in and remembers the session.

```bash
shopify theme list --store my-store
```

You need a staff account with permission to manage themes, or a collaborator account on a client store. For automation, use a Theme Access password instead (see [Deploying from CI](#deploying-from-ci)).

## Start a theme

```bash
# Start from the starter theme
shopify theme init my-theme

# Or start from an existing theme on the store
mkdir client-theme && cd client-theme
shopify theme pull --store my-store --theme 123456789012
git init
```

Commit the pulled theme as the first commit before you change anything. It gives you a clean diff of your own work and a way back.

## Local development with theme dev

```bash
shopify theme dev --store my-store
```

`theme dev` uploads your local files to a hidden **development theme** on the store and serves a preview at `http://127.0.0.1:9292`. It watches your files: CSS and section changes are hot reloaded, other changes reload the page. The development theme does not appear in the theme library and is not visible to customers.

Useful flags:

| Flag | Purpose |
| --- | --- |
| `--store my-store` | Store to use (or set `SHOPIFY_FLAG_STORE`). |
| `--port 9393` | Use another port when 9292 is taken. |
| `--host 0.0.0.0` | Make the preview reachable from your phone on the same network. |
| `--live-reload off` | `hot-reload` (default), `full-page` or `off`. |
| `--theme-editor-sync` | Pull changes made in the theme editor of the development theme back to your local JSON files. |
| `--store-password secret` | Needed when the storefront is password protected. |
| `--open` | Open the preview in your browser. |

The terminal also prints a link to the theme editor for the development theme, so you can test schema settings and presets while you code.

## Push, list, share and publish

```bash
# See every theme with its id and role (live, unpublished, development)
shopify theme list

# Upload to a new unpublished theme (safe: nothing customer-facing changes)
shopify theme push --unpublished

# Upload to an existing theme by id or name
shopify theme push --theme 123456789012

# Upload as a new unpublished theme and print a preview link for the client
shopify theme share

# Open the preview or editor of a theme
shopify theme open --theme 123456789012 --editor

# Publish a theme after review
shopify theme publish --theme 123456789012
```

Pushing to the live theme asks for confirmation. Keep it that way: push to an unpublished copy, review it with the client, then publish. In scripts, `--allow-live` skips the prompt, so use it only in a deliberate release job.

By default `push` deletes remote files that do not exist locally. Use `--nodelete` when you push a partial checkout.

## Pulling merchant changes

Merchants edit JSON templates, section groups and `config/settings_data.json` through the theme editor. Those edits only exist on the store until you pull them. Pushing an old local copy silently overwrites them.

Before every push to a theme the merchant uses:

```bash
shopify theme pull --theme 123456789012 --only "templates/*.json" --only "sections/*.json" --only config/settings_data.json
git diff --stat
git commit -am "Sync theme editor changes from the store"
```

A good team rule: **code changes go from Git to the store; content changes go from the store to Git.** Never hand-edit a JSON template that the merchant is also editing in the theme editor on the same day.

## Selecting files with only and ignore

`push`, `pull` and `dev` accept `--only` and `--ignore` with glob patterns. Repeat the flag for several patterns.

```bash
# Push only CSS and JavaScript after a quick fix
shopify theme push --theme 123456789012 --only "assets/*.css" --only "assets/*.js"

# Develop without overwriting the store's settings and templates
shopify theme dev --ignore config/settings_data.json --ignore "templates/*.json"
```

For patterns that always apply, create `.shopifyignore` in the theme root. It uses one pattern per line:

```text
# Files the CLI never uploads or downloads
config/settings_data.json
templates/*.json
sections/*-group.json
node_modules/
src/
```

Keep build sources (`src/`, `node_modules/`, tests) outside the theme upload. Only the theme folders listed in the [theme structure](01-online-store-2-0-and-theme-structure.md#theme-folder-structure) belong on the store.

## Theme Check and packaging

Theme Check is the theme linter. It finds Liquid syntax errors, missing translations, unknown objects and filters, invalid schemas, parser-blocking scripts and more.

```bash
# Lint the theme in the current folder
shopify theme check

# Fix what can be fixed automatically
shopify theme check --auto-correct

# Create a .theme-check.yml config file
shopify theme check --init

# Machine-readable output for CI
shopify theme check --output json
```

The Shopify Liquid extension for VS Code runs the same checks as you type. More on configuring checks in [Theme Check and quality](11-localization-and-theme-quality.md#theme-check-and-quality).

To create a zip for manual upload or a Theme Store submission:

```bash
shopify theme package
```

The zip only contains the standard theme folders, so build tooling never leaks into it.

## GitHub integration

The Shopify GitHub integration connects a branch to a theme in the store admin (**Online Store > Themes > Add theme > Connect from GitHub**). After that:

- Every commit pushed to the branch is deployed to the connected theme.
- Every save in the theme editor is committed back to the branch by Shopify.

Rules that keep this sane:

1. Connect a separate branch per theme: for example `main` to the live theme and `staging` to an unpublished copy.
2. Pull before you push to the branch. Shopify commits editor changes, so your local branch falls behind quickly.
3. Merge feature branches into `staging`, review in the staging theme, then merge `staging` into `main`.
4. The theme must be at the root of the branch. If you use a build step, commit the built theme to the connected branch.

## Deploying from CI

For automated deploys, install the **Theme Access** app on the store and create a password for the developer. Give the CLI the password and the store through environment variables, never in the repository:

```bash
export SHOPIFY_CLI_THEME_TOKEN="value from the Theme Access email"
export SHOPIFY_FLAG_STORE="my-store.myshopify.com"

shopify theme check --fail-level error
shopify theme push --theme 123456789012 --nodelete --json
```

`--json` prints the result, including the preview URL, in a format scripts can read. Run Theme Check before the push so a broken theme never reaches the store.

## Checklist

- [ ] The theme is in Git and the first commit is the untouched theme from the store.
- [ ] Development happens with `shopify theme dev`, never by editing the live theme in the code editor.
- [ ] Merchant edits are pulled and committed before every push.
- [ ] `.shopifyignore` keeps build files and merchant-owned JSON out of uploads where needed.
- [ ] Releases go to an unpublished theme first and are published after review.
- [ ] Theme Check runs locally and in CI with no errors.
- [ ] CI uses a Theme Access password stored as a secret, not a personal login.
