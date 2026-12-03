# Third-party notices

Leak Clock's own code is MIT licensed (see `LICENSE`).
The items below are by others and keep their own licences.
The MIT licence of this repository does not apply to them.

## React Bits: CountUp

File: `src/vendor/react-bits/CountUp.tsx`, copied from https://github.com/DavidHDev/react-bits (`src/ts-default/TextAnimations/CountUp/CountUp.tsx`) on 2026-12-02.
It is used inside this application to roll the yearly figure into place.
The component itself is not offered for reuse from this repository; under its licence it may not be redistributed on its own.
Its licence, as published in that repository's `LICENSE.md` on 2026-12-02:

```
MIT + Commons Clause License Condition v1.0

Copyright (c) 2026 David Haz

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, and distribute the Software **as part of an application, website, or product**, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

## Commons Clause Restriction

You may use this Software, including for any commercial purpose, **so long as you do not sell, sublicense, or redistribute the components themselves-whether alone, in a bundle, or as a ported version.**

The same restriction covers the React Bits tools (Background Studio, Texture Lab, Shape Magic, Center Stage, Sound Lab and any tools added later) and the sounds in the sound library. **You may not sell, sublicense, or redistribute the tools or the sounds themselves, or offer the tools or a substantially similar copy of them as a hosted service-whether alone, in a bundle, or as a ported version.**

What you make with the tools is yours to use. You can use exported code, images, videos, and audio files in any personal or commercial application, website, or product, including paid ones. **You may not sell or redistribute the exports on their own, either individually or as the product itself, such as a sound, texture, background, or template pack.**

## No Warranty

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Packages in the built site

| Package | Version | Licence |
|---|---|---|
| react, react-dom | 19.3.1 | MIT |
| scheduler (used by react-dom) | 0.28.0 | MIT |
| motion, framer-motion, motion-dom | 14.14.0 | MIT |
| motion-utils | 14.7.0 | MIT |
| tslib | 2.9.1 | 0BSD |

## Fonts, self-hosted from npm

| Font | Package | Version | Licence |
|---|---|---|---|
| Space Grotesk | @fontsource/space-grotesk | 5.3.0 | SIL Open Font License 1.1 |
| DM Sans | @fontsource/dm-sans | 5.3.0 | SIL Open Font License 1.1 |
| JetBrains Mono | @fontsource/jetbrains-mono | 5.3.0 | SIL Open Font License 1.1 |

The full licence text of each font ships in its package (`node_modules/@fontsource/<name>/LICENSE`).

## Quoted figures

The app quotes short sentences from three public pages, credited next to each figure and listed in the README: the U.S. EPA WaterSense "Fix a Leak Week" page, WSSC Water's "Leaks" page, and the USGS Water Science School drip calculator.
No other data set is bundled.
