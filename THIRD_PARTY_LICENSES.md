# NEURAL NITRO · Third-party licenses

**Audit date** 31 December 2026 · **Local baseline** [280182f](https://github.com/kashiiinath/Neural-Nitro/commit/280182fc11e3c2bbc2ea8d22da5bc53612f1058d) plus the working tree.

**Distribution review remains open.** The software notices are present. The inherited music, voice recordings and artwork have no documented general redistribution grant in the material reviewed. These assets occur in source, web assets and packaged builds. Resolve the [asset register](docs/licensing/ASSETS.md) before publishing or supplying copies. This report records evidence and does not grant rights.

## Game code

NEURAL NITRO builds on **Rolling Start** by [Tak-John Cheung](https://github.com/takJohn). The comparison uses the [v1.1.0 release commit](https://github.com/takJohn/rolling-start/tree/db4df32cfb796802e8b62cd39ddedfba0e7f1125) of 28 December 2026. The upstream [README and credits](https://github.com/takJohn/rolling-start/blob/db4df32cfb796802e8b62cd39ddedfba0e7f1125/README.md) limit the grant to Cheung’s original code. The exclusions cover music, sound effects, voice recordings, artwork and branding, including embedded content. Third-party components keep their own terms.

**Copyright © 2026 Tak-John Cheung.** The complete [MIT license](LICENSE) and [game copy](game/LICENSE) remain intact. Include the copyright, permission and warranty text when copying or distributing the software or substantial parts of it, including modified copies. Keep the original attribution on inherited portions. No blanket license for later additions was established.

The upstream credits name **XCH LONDON LIMITED** as producer and [@creativedrewy](https://github.com/takJohn/rolling-start/pull/1) for the original mobile steering and pedals. Preserve that credit with [touch.ts](game/src/touch.ts), [touch.css](game/src/touch.css) and related controls. No standalone contributor grant was found in this checkout. The upstream credits also identify OpenAI Codex and Google Gemini Antigravity as development tools. These credits establish neither title to every file nor permission for recordings.

### File provenance

The [current file ledger](docs/licensing/files.csv) covers 672 tracked and non-ignored untracked game paths outside this report and its supporting audit directory. It includes copies under `assets/`. The [upstream crosswalk](docs/licensing/upstream.csv) lists all 332 upstream blobs, their hashes, same-path comparisons against all three local commits and current matches, including renamed files. In the first local commit, 297 upstream blobs had an identical local counterpart. Content equality establishes shared material. It does not prove the exact import route or sole authorship.

| Evidence in the current ledger | Paths | Reading |
| --- | ---: | --- |
| identical / LF match | 126 / 181 | Equal Git blob, or equal after CRLF conversion only. Includes media, packages and notices with independent terms. |
| changed since exact import | 23 | The first local version at this path matched upstream. Review later changes, including replacements such as the changelog. |
| adapted | 27 | Same-path source with substantial shared lines, including racing, physics, controls, menus, audio, tests and LAN hosting. |
| shared test helper | 1 | The loader at the start of `game/tests/circuits.cjs` matches the upstream test harness used by `contender-pace.cjs` and related tests. |
| generated mix | 33 | Derived bundles or HTML. Treat their components separately. |
| path only / unmatched | 5 / 276 | No positive whole-file attribution. Review local authorship, external sources and any embedded material. |

For `adapted` files, the comparison column counts distinct trimmed upstream lines longer than 18 characters also found locally, divided by the number of qualifying upstream lines. [Additional overlap checks](docs/licensing/similarity.csv) compare new paths with upstream game source using overlapping 25-token windows of at least 70 characters after whitespace removal, reporting five or more shared windows. Generic canvas setup in `motorpool.ts` and `patnaDistrict.ts`, and compiler setup in `challenge.cjs` and `network.cjs`, remain inconclusive. Strong overlap also appears in the earlier UI stylesheet and two parent-workspace backups. Rewritten or indirectly sourced content may evade these checks.

The [separate contribution record](docs/licensing/CONTRIBUTIONS.md) explains the limits of personal attribution, including for Kashi Nath Kumar. For an action list, filter the ledger by **rights or review**. Retain licenses on inherited portions even where a file also requires review.

## Software notices and sources

| Component | Attribution and terms | Where it is used |
| --- | --- | --- |
| [Three.js r170](https://github.com/mrdoob/three.js/tree/r170) | Copyright © 2010-2024 three.js authors · [MIT](THREE-LICENSE.txt) | Rendering, scene math, controls and simulation, LAN race logic, export tools and tests. Keep the full notice with distributions. |
| [Vite 6.4.6](https://github.com/vitejs/vite/tree/v6.4.6) | Copyright (c) 2019-present, VoidZero Inc. and Vite contributors · [MIT and bundled notices](docs/licensing/VITE-LICENSE.md) | Development server, production builds and module preload polyfill. Browser notices include the core MIT text. |
| [esbuild 0.25.12](https://github.com/evanw/esbuild/tree/v0.25.12) | Copyright (c) 2020 Evan Wallace · [MIT](docs/licensing/ESBUILD-LICENSE.md) | Transitive via Vite, imported directly by LAN build and split-screen tests. LAN host contains bundler helpers. |
| [QRCode for JavaScript](https://github.com/kazuhikoarase/qrcode-generator) via [qrcode-terminal 0.12.0](https://github.com/gtanner/qrcode-terminal) | Copyright (c) 2009 Kazuhiko Arase · [MIT, Apache 2.0 text and package attribution](game/lan/QR-LICENSE.txt) | Upstream [vendored bundle](game/lan/vendor/qr.cjs) used in LAN invitations. The header identifies Arase’s code as MIT. Preserve the entire combined file, including modification and trademark notes. |
| [TypeScript 5.9.3](https://github.com/microsoft/TypeScript) | Microsoft · Apache-2.0 | Type checking and test transpilation. Retain its license and third-party notices when distributing the tool. |
| [@types/three 0.170.0](https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/three) | Microsoft Corporation notice, DefinitelyTyped contributors · MIT | Development declarations. The transitive types and helper packages are itemized below. |
| [Node.js](https://github.com/nodejs/node/blob/v22.24.0/LICENSE) | Node.js contributors and bundled projects · MIT and additional terms in the runtime license | Local tools and LAN host. [Desktop packaging](game/lan/package.py) targets v22.24.0 and copies the supplied runtime license. Verify it against each archive before shipping. |
| [Playwright Core 1.66.1](https://github.com/microsoft/playwright) | Microsoft · Apache-2.0 | Browser tests resolve this from the parent tools directory. Chrome is an external test browser. |
| [Prettier 3.9.6](https://github.com/prettier/prettier) | Prettier contributors · MIT plus bundled notices | Outer workspace formatter. Keep its LICENSE and THIRD-PARTY-NOTICES.md. |
| [Blender](https://www.blender.org/about/license/) and [Python](https://docs.python.org/3/license.html) | Blender contributors, GPL · Python Software Foundation and contributors, PSF and included terms | External model generation and packaging tools. Tool licensing alone supplies no evidence of ownership of models or source material. |

### Three.js and package coverage

The [Three.js index](docs/licensing/three.csv) lists 122 runtime or type references, one export tool, 25 tests, 19 web bundles and five local output files. It includes direct imports, test lookups through Vite and bundle header matches. [Other import sites](docs/licensing/imports.csv) include the build, tests and Blender scripts. [Vite configuration](game/vite.config.ts), [LAN build](game/lan/build.mjs) and [offline packaging](game/tests/package.mjs) also handle Three.js notices.

The [r170 examples](https://github.com/mrdoob/three.js/tree/r170/examples/jsm) supply GLTFLoader, RGBELoader, GLTFExporter, BufferGeometryUtils, Water and Reflector. Retain upstream source comments when copying these modules. Water credits Slayvin, Lee Stemkoski and 29a.ch. RGBELoader references the [Cornell RGBE implementation](https://www.graphics.cornell.edu/~bjw/rgbe.html). No separate license file for these six helpers appeared in the installed package. Unused examples and optional codecs in a developer installation are outside the observed game imports.

All four direct package ranges match upstream. The [lockfile](game/package-lock.json) differs from the first import in the root package name. The [dependency table](docs/licensing/dependencies.csv) records every locked package with version, role, source, declared terms, first notice or family attribution, and installation status. Of **73** packages, 69 declare MIT, two BSD-3-Clause, one ISC and one Apache-2.0. Only 23 were installed locally. The remaining 50 include optional architecture packages and [fsevents](https://github.com/fsevents/fsevents/blob/v2.3.3/LICENSE). Verify the actual platform notices if shipping those binaries.

[Installed dependency notices](docs/licensing/DEPENDENCY-NOTICES.txt) collect the other available root licenses and notices, including Rollup’s bundled dependencies and TypeScript’s third-party text. Identical texts are grouped. The Three.js, Vite and esbuild originals are linked separately above. Keep complete vendor license files when repackaging tools. A metadata field or first copyright line is insufficient as a substitute.

## Builds, backups and verification

- [Web entry](index.html), offline HTML and LAN web HTML contain full MIT notices for the original game code, Three.js and the Vite polyfill. Keep the entry page with its chunks. The older `assets/index-B5E2p7bH.js` and `assets/index-Drs9RunB.css` match upstream after newline conversion. Historical chunks can still expose assets even if the current entry no longer references them.
- [Local outputs](docs/licensing/outputs.csv) records 226 generated files, including the single-file game, LAN host, browser assets and test bundle. LAN packaging now also copies the Three.js and esbuild notices alongside LICENSE and QR-LICENSE.txt. No desktop archive was produced or inspected during this audit.
- [Removed paths](docs/licensing/archive.csv) lists 262 historical path and blob pairs absent from the working tree. [Workspace inventory](docs/licensing/workspace.csv) covers the enclosing repository’s tracked files outside the nested game and the local audit backup. It flags reference photographs, earlier game files, screenshots and tools. Ignored development caches, system software and arbitrary files outside those scopes are excluded.
- From the game repository root, run `node docs/licensing/check.mjs`. Use `node docs/licensing/check.mjs --builds` when dist, offline and LAN outputs exist. The check compares four notices to the pinned hashes, verifies lockfile versions, licenses and sources, and checks complete embedded texts. It cannot establish media permissions.

This is a working-tree snapshot. Git blob IDs use the contents at review time. Future changes, additional upstream revisions, historical release archives and separately held agreements require fresh review.
