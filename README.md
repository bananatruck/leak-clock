# Leak Clock

Read your water meter twice with no water running, and see the leak in gallons a year, with every step of the arithmetic on screen.

Live site: https://bananatruck.github.io/leak-clock/

Built for [Green Shift Hacks](https://green-shift-hacks.devpost.com/) (deadline Dec 10, 2026, 2:00 pm PST).

## The problem and who it is for

A renter's water bill jumps and nothing at home has changed.
They cannot see inside the walls, and they do not know whether something is leaking or the bill is wrong.
The standard first test needs no tools: read the water meter, use no water for a while, and read it again.
The hard part is turning two meter numbers into something a person can act on and show a landlord: how big the leak is, what it costs, whether the meter could even see it, and what to check first.
Leak Clock is for that person, standing at the meter with a phone.

## What it does

1. **The meter test.** You pick the unit your meter counts in (gallons, cubic feet or cubic metres) and the smallest step you can read on it.
   You type the first reading, start the clock (or type how long you waited), and type the second reading.
2. **The worked sum.** The app subtracts the readings, converts to gallons if needed, and scales to a day and a year, line by line: for the sample, 18,403.4 - 18,402.3 = 1.1 gal in 2 h, × 1,440 ÷ 120 = 13.2 gal a day, × 365 = 4,818 gal a year.
   The yearly cost uses the rate you enter.
3. **The resolution rule.** Each reading may be off by up to one step of the dial, so the true change lies within one step either side of the shown change.
   A leak is reported only when even the low end is above zero, that is when the meter moved more than one step.
   Otherwise the app says "too small for this meter to show", gives the most the leak could be (rounded up), and says how much smaller a leak an 8-hour wait would show.
   A reported leak always comes with its range (for the sample, between 4,400 and 5,300 gallons a year).
4. **What to check next.** The toilet dye test, faucet drip counts and showerhead drip counts, in an order that follows published typical leak sizes (below), with a bar on each showing how much of your measured flow a typical leak of that kind would account for.
   You can count drips per minute for each faucet; the app converts them to gallons a day and subtracts them from the leak.
   A coloured bowl in the dye test is reported as "likely the toilet", never turned into a number; when more than a small toilet leak's 200 gal a day is left, the verdict says so.
5. **Before and after the repair.** A leak result offers "Test again after the repair".
   The app keeps the first test (in the same saved state) and, once the second is done, subtracts the ranges: the reduction is at least the before test's low end minus the after test's high end.
   It shows a number, rounded down, only when that is above zero; otherwise it says "this meter cannot show a reduction yet".
   From the sample, one click fills in a labelled sample test after the repair with the meter holding still for 2 hours: at least 3,900 gallons a year less (4,380 - 438 = 3,942).
6. **Send it to your landlord.** One button copies the worked sum as plain text, with both tests when there are two, to paste into a message.
   Nothing is sent from the page.

The page opens on a short landing page whose hero runs the real result component on the sample readings, then hands over to the app further down the same page (`#app`).

## Expected environmental benefit

Leak Clock does not claim savings for anyone.
What it does is make one person's leak measurable in gallons, with the arithmetic shown, so it can be found, fixed and checked.
For the sample readings the app shows about 4,800 gallons a year passing the meter that nobody uses; fixing that leak keeps that water in the supply.
Running the test again after the repair shows the reduction the meter can support: for the sample, a meter holding still for 2 hours gives at least 3,900 gallons a year less.
The figure for any real home is the one that person's own readings produce.

## Reference figures and where they come from

Every figure below is quoted word for word in `src/core/sources.ts` with the date it was read from the page named, and is shown in the app next to the place it is used, with a link and that date.
The reference figures used by the arithmetic were read on 2026-12-02.

| Figure as quoted | Used for | Source, read 2026-12-02 |
|---|---|---|
| "Check your water meter before and after a two-hour period when no water is being used." | the default wait of 2 hours | U.S. EPA WaterSense, Fix a Leak Week, https://www.epa.gov/watersense/fix-leak-week |
| "If any color shows up in the bowl after 10 minutes, you have a leak." | the dye test instructions | same EPA page |
| "A leaky faucet that drips at the rate of one drip per second can waste more than 3,000 gallons per year." | faucet reference: 3,000 ÷ 365 = 8.2 gal a day | same EPA page |
| "A showerhead leaking at 10 drips per minute wastes more than 500 gallons per year." | showerhead reference: 500 ÷ 365 = 1.4 gal a day | same EPA page |
| "A small toilet leak can waste about 200 gallons each day." | toilet reference: 200 gal a day | WSSC Water, Save Water and Money - Repair Leaks!, https://www.wsscwater.com/leaks |
| "One gallon = 15,140 drips" (the page assumes a drip of 1/4 millilitre and says a drip has no scientific definition) | turning your drip count into gallons | USGS Water Science School, Drip calculator, https://water.usgs.gov/edu/activity-drip.html |

### Context figures (not used in any calculation)

The landing page shows two national figures in one block labelled as context, with the link and the date read.
They are never used in the arithmetic (a test checks that no module in `src/core` other than `sources.ts` refers to them) and are never presented as savings Leak Clock achieves.

| Figure as quoted | Source, read 2026-12-10 |
|---|---|
| "The average household's leaks can account for more than 9,300 gallons of water wasted every year and nine percent of homes have leaks that waste 50 gallons or more per day." | U.S. EPA WaterSense, Fix a Leak Week, https://www.epa.gov/watersense/fix-leak-week |
| "Household leaks can waste nearly 1 trillion gallons of water annually nationwide" | same EPA page |

Unit conversions are definitions, not sourced figures: 1 US gallon is 231 cubic inches (so 1 cubic foot is 7.4805 gallons), and 1 US gallon is 3.785411784 litres (so 1 cubic metre is 264.17 gallons).

The default water rate, $6.00 per 1,000 gallons, is a sample.
It is not any city's tariff, and the app labels it "sample" until you change it.

## What is real and what is sample

- **Real:** the arithmetic, the resolution rule, the unit conversions, the quoted reference figures and their links, the clock, saving the test in your browser, and copying the sum.
- **Sample:** the readings shown on first load (18,402.3 and 18,403.4 gallons, 2 hours apart) and the water rate.
  Both are labelled "sample" in the hero, in the app and in the copied text until you start your own test or change the rate.
- **Scenario:** Rosa, the renter on the landing page and in the Devpost story, is made up and marked as a scenario.
  Her readings are the sample readings.
- No model, server, account or key is involved anywhere.

## Run it

Needs Node.js 22.18 or later and pnpm.

```sh
pnpm install
pnpm dev          # http://localhost:5173/leak-clock/
```

Checks, the same as CI:

```sh
pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm smoke
```

- `pnpm test` runs 86 Vitest tests in 6 files: parsing readings, the meter test and its resolution rule in all three units, the worked sum, cost, rounding, the check order, drip tally and verdicts, the before and after comparison, the context figures (and that no arithmetic module uses them), the state and its saved copy, the hero walkthrough frames, and the whole app with Testing Library.
- `pnpm smoke` drives the production build in Chromium at 1440 and 390 pixels wide and once with reduced motion: 63 checks, including a walkthrough window that keeps one height through its loop, pausing it from the keyboard, cumulative layout shift under 0.05, the skip link as first tab stop, the labelled context block, the sample before and after reached from the keyboard, a real clock run, a one-step change refused, a full result, the drip and dye verdicts, a re-test of the user's own leak, visible keyboard focus, no horizontal scrolling and no page errors.
  Pass a folder to keep its screenshots: `pnpm smoke ./shots`.
  Set `CHROMIUM_PATH` if Chromium is not found.
- `node scripts/shots.ts ./shots` saves full-page screenshots of the landing page at both widths.

The production JavaScript is 111,017 bytes gzipped (`pnpm build && gzip -c dist/assets/*.js | wc -c`), most of it React and the animation library.

## Design

The page follows the house design language shared by the author's hackathon entries: warm neutral canvas, Space Grotesk for display, DM Sans for text, JetBrains Mono for amounts, and one accent per site.
Leak Clock's accent is teal `#19c3c8`, used for buttons, bars and the painted hero panel, with ink `#151413` on it (contrast 8.5:1).
Numbers that carry the leak's size use the darker accent ink `#0b6e72` (5.5:1 on the surface `#f7f5f0`, 5.1:1 on the canvas `#efebe4`).
The one orchestrated motion is the yearly figure rolling into place like a meter wheel, in the hero walkthrough and after the second reading; it waits for typing to pause, and it is off under `prefers-reduced-motion`, where the walkthrough is a still without a pause control.

## Limits

- **It measures water passing the meter, not leaks as such.** An ice maker, a water softener, an automatic irrigation timer or a neighbour on a shared meter will read as a leak.
- **Only as fine as the step you can read.** A change of one step or less is never reported as a leak, so a slow leak on a coarse dial needs a longer wait.
  The app also cannot know if a meter under-registers very low flows.
- **A year is a straight line.** The yearly figure assumes the leak runs at the measured rate all year; toilet leaks often come and go.
- **One rate.** Tiered rates, sewer charges and fixed fees are not modelled; the default rate is a sample.
- **Drip sizes vary.** The EPA's 3,000 gallons a year at one drip a second and the USGS's quarter-millilitre drip (about 2,100 gallons a year at one drip a second) do not agree; the app uses the USGS conversion for your own count and says so, and uses the EPA figure only to order the checks.
- **The check order uses typical figures.** A faucet dripping faster than once a second can waste more than the reference says; the order is a starting point, not a diagnosis.
- **A before and after comparison is only as fine as the two tests.** A short test after the repair often cannot show a reduction, and the app says so rather than give a number.
- **No dark theme.** The page is light only.
- **Saved only in this browser.** The test is kept in `localStorage` on this device so the clock survives closing the page; clearing site data clears it.

## Third-party software

Runtime: React and React DOM (MIT), Motion (MIT, used by the CountUp component) and its helpers, and three fonts under the SIL Open Font License, all self-hosted from npm.
One React Bits component, CountUp, is copied into `src/vendor/react-bits/` with its notice; React Bits is licensed MIT with the Commons Clause, which allows use inside an application and does not allow redistributing the component itself.
Full details and versions are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
Development tools (not shipped): Vite and @vitejs/plugin-react, Vitest, jsdom, Testing Library, TypeScript, ESLint with typescript-eslint and eslint-plugin-react-hooks, and playwright-core (no browser download; it drives an installed Chrome).

## How it was made

Leak Clock was built from scratch by AI coding agents directed by its author, inside the Green Shift Hacks submission period; the first commit is from 2026-12-02 and no code existed before it.

## Licence

MIT, see [LICENSE](LICENSE).
