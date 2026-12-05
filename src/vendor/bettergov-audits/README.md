Copied unchanged from https://github.com/bettergovph/audits (MIT, see
LICENSE), commit 160f7df60e0f0b11fee03c6aef49a3e7ef24e6d8:

- `components/LocalityPage.tsx`, `components/LocalitySearch.tsx`,
  `types.ts`, `utils/format.ts`: from `web/src/`.
- `audits.css`: `web/src/index.css`, nested under `.bga` so it applies only
  inside the audits page. `:root` and `html, body` became `&`.

`src/pages/Audits.tsx` feeds the page from the public API. To update, copy
the files again from upstream.
