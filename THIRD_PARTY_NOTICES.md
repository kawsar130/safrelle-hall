# Third-Party Notices

Safrelle Hall's own code and brand material are covered by [LICENSE](LICENSE). The software below is by other people and stays under its own licence.

## Code copied into this repository

### parallax-threejs

- Project: <https://github.com/propersloth/parallax-threejs> (version 0.4.12)
- Licence: MIT
- What it is here: the scaffold that the plugin's `init` command copies into a project. It is used for interactive visual checks during development. It is not part of the store that visitors load.
- Files, copied unchanged:
  - `lib/`
  - `scripts/`
  - `test/visual/`
- Files built from its templates: the `tasks`, `imports` and `nodeModulesDir` entries in `deno.json`.

```text
MIT License

Copyright (c) 2026 Sean Corbett O'Donnell

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to
deal in the Software without restriction, including without limitation the
rights to use, copy, modify, merge, publish, distribute, sublicense, and/or
sell copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
DEALINGS IN THE SOFTWARE.
```

## Packages the store is built with

These are installed from npm and are not copied into this repository. The built site bundles them. Each package's full licence text is in its folder under `node_modules/` after `npm ci`.

| Package | Used for | Licence |
| --- | --- | --- |
| [three](https://threejs.org/) | The 3D scene | MIT |
| [react](https://react.dev/), react-dom | The HTML interface | MIT |
| [zustand](https://github.com/pmndrs/zustand) | Cart, selection and settings state | MIT |
| [gsap](https://gsap.com/) | The add-to-cart motion | GSAP standard "no charge" licence: <https://gsap.com/standard-license> |
| [@fontsource/cormorant-garamond](https://fontsource.org/fonts/cormorant-garamond) | Display font | SIL Open Font License 1.1 |
| [@fontsource/inter](https://fontsource.org/fonts/inter) | Interface font | SIL Open Font License 1.1 |

The `three` package carries other people's code inside it. These parts also ship to visitors, and each has its own licence:

| Part of three | Used for | Licence |
| --- | --- | --- |
| [Basis Universal](https://github.com/BinomialLLC/basis_universal) texture decoder | Turns the label textures into a format the visitor's GPU reads | Apache License 2.0 |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) decoder, Copyright (C) 2016-2026 Arseny Kapoulkine | Unpacks the bottle model | MIT |
| [Zstandard](https://github.com/facebook/zstd) decoder, in the [zstddec](https://github.com/donmccurdy/zstddec) wrapper | Part of three's texture loader, and shipped with it. It unpacks the Zstandard data of texture files that are not Basis textures; the label files do not use it | BSD 3-Clause for the decoder (Facebook), MIT for the wrapper. Both licence names are from the zstddec project's own page, as the shipped file states none |
| [ktx-parse](https://github.com/donmccurdy/ktx-parse) | Part of three's texture loader: reads the structure of the label files | MIT |

Development tools (Vite, Vitest, Playwright, TypeScript, oxlint and others) are listed in `package.json` and are not shipped to visitors.

A licence file that ships with the built site is planned as part of the production workflow.
