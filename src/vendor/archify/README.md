# Archify (browser subset)

Diagram renderer from https://github.com/tt-a1i/archify (MIT, see `LICENSE`), version 2.16.0,
commit `c826e6c`: the same version that klip_docs uses.

Archify is a Node program that writes HTML files when a site is built. The dashboard draws
live data, so this folder keeps only what the browser needs:

| File | From | Changes |
|---|---|---|
| `architecture.mjs` | `renderers/architecture/render-architecture.mjs` | The routing and drawing code, inside `renderArchitecture(diagram)`. No grid layout, frames, legend, brand logos, validation or files. New `sigil` and `ariaLabel` on components. |
| `geometry.mjs` | `renderers/shared/geometry.mjs` | No diagnostics and no `process.env`. |
| `svg.mjs` | `renderers/shared/{utils,cli,i18n}.mjs` | Only the functions used here. Simpler `focusNodeAttrs`. |
| `text-fit.mjs` | `renderers/shared/text-fit.mjs` | Import path. |

The colors are in `components/dashboard/sites_flow.css`, from the CMS design tokens.
Archify draws diagrams, not charts: those are in `components/dashboard/charts`.
