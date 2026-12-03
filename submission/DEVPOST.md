# Leak Clock - Devpost text

Demo video: https://youtu.be/u2MBoAtHt40

## Title

Leak Clock

## Tagline

Two water meter readings in, gallons a year out, with every step of the arithmetic on screen.

## The story

Scenario: Rosa is a made-up renter in Long Beach.
Her water bill jumped and nothing at home changed.
The obvious fix is to call the landlord, but all she has is a bigger number and a guess, and a guess is easy to wave away.
Her water meter can settle it: read it, use no water for two hours, read it again.
The turn is doing that sum honestly.
Leak Clock takes her two readings, 18,402.3 and 18,403.4 gallons, and shows each step: 1.1 gallons in 2 hours is 13.2 gallons a day, about 4,800 gallons a year.
It ranks the toilet first, the dye test turns her bowl blue, and she pastes the worked sum into a message to her landlord.
The limit: a meter is only as fine as its smallest step, so Leak Clock refuses to call a one-step change a leak and says how long to wait instead.
After the repair, Rosa runs the test again and watches the meter hold still.

## The problem

A water bill goes up and the person paying it cannot see inside the walls or the toilet tank.
Renters especially have to convince someone else that there is a leak before anything is fixed.
The meter test is the standard first step, but two raw meter numbers do not say how big the leak is, what it costs, whether the meter could even see it, or what to check first.

## Intended users

Renters and households who have a water meter they can read and a bill they do not understand, standing at the meter with a phone.
The app is built for a 390 pixel wide screen first: large number fields, plus and minus buttons, and no long text to type.

## Our approach

- **The two-reading meter test, guided.** Pick the unit your meter counts in (gallons, cubic feet or cubic metres) and the smallest step you can read, type the first reading, start the clock, and type the second reading when the time is up.
  The clock and the readings are kept in the browser, so the page can be closed during an overnight test.
- **The arithmetic as a worked sum.** Difference, conversion to gallons where needed, × 1,440 ÷ minutes waited for a day, × 365 for a year, × your rate for the cost.
  Every line is on screen and can be copied as plain text.
- **An honest resolution rule.** Each reading may be off by up to one step of the dial, so a change of one step or less could be no leak at all.
  The app never reports a leak in that case: it says "too small for this meter to show", gives the most the leak could be, and says what a longer wait would reveal.
  A reported leak comes with its range.
- **Checks in order.** The toilet dye test, faucet drip counts and showerhead drip counts are ordered by how much of the measured flow a typical leak of that kind would account for, using figures quoted from the EPA, WSSC Water and the USGS, each shown with its link and the date it was read (2026-12-02).
  Counted drips are converted to gallons and subtracted; a coloured bowl is reported as likely, never as a number.

## Expected environmental benefit (Environmental Impact)

The criterion asks how clearly a project reduces resource use.
Leak Clock's answer is to make one household's leak measurable in gallons, so it gets found, fixed and checked.
It states the benefit only as what the user's own numbers show, never as savings achieved by anyone:

- For the bundled sample readings the app shows 4,818 gallons a year (about 4,800, between 4,400 and 5,300 given the meter's 0.1 gallon step) passing the meter that nobody uses.
  Re-run: open the live site, or run `pnpm test` (the test "works the sample: 1.1 gal in 2 h is 13.2 gal a day and 4,818 gal a year" in `tests/core.test.ts`).
- Fixing a leak keeps that water in the supply, and the same test run after the repair shows whether the meter holds still, so the saving can be confirmed by the person who made it.
- The worked sum is written to be pasted into a message to a landlord or utility, which is where a renter's fix actually starts.
- No claim is made about how many people will use it or how much water it will save in total; nothing like that has been measured.

## How we built it

- React 19, TypeScript and Vite, as a static site on GitHub Pages with no server, account or key.
- All arithmetic lives in small pure modules (`src/core/`): reading parser, units, the meter test with its resolution rule, rate, check ranking and drip tally, and the worked sum.
- Landing page and app on one route: the hero runs the real result component on the sample readings as a looping walkthrough with a pause control, and the app sits below it.
- One React Bits component (CountUp, in roll mode) rolls the yearly figure into place like a meter wheel, once typing pauses; it is off under reduced motion.
- Self-hosted fonts (Space Grotesk, DM Sans, JetBrains Mono).
- Tests: 62 Vitest tests in 4 files (`pnpm test`) and a 44-check browser smoke test of the production build at 1440 and 390 pixels wide plus a reduced-motion pass (`pnpm build && pnpm smoke`).
  GitHub Actions runs lint, type-check, tests, build and the smoke test on every push and pull request.

How it was made: Leak Clock was built from scratch by AI coding agents directed by the author, inside the Green Shift Hacks submission period; the first commit is from 2026-12-02.

## Tools used

React, TypeScript, Vite, Motion, React Bits (CountUp), Vitest, Testing Library, jsdom, ESLint, Playwright (playwright-core), GitHub Actions and GitHub Pages.
Public reference pages: U.S. EPA WaterSense "Fix a Leak Week", WSSC Water "Leaks", USGS Water Science School drip calculator.

## Challenges we ran into

- Stating what a meter can and cannot see.
  Floating-point subtraction makes 0.3 - 0.2 slightly less than 0.1, which would wrongly flip a one-step change; the rule compares in whole steps with a tolerance, and a test pins it.
- Keeping reference figures honest.
  The EPA and the USGS imply different drip sizes, so the app uses one for converting your own count and the other only for ordering the checks, and says so.
- A clock stopped after a few seconds used to round the wait to zero minutes; it now keeps whole seconds, and a test pins that.

## Accomplishments that we're proud of

- The resolution rule: the app would rather say "too small for this meter to show" than print a number the meter cannot support.
- Every reference figure on screen has its source link and the date it was read next to it.

## What we learned

The most useful thing a measuring tool can say is sometimes "not enough data yet", together with how much more data would answer the question.

## What's next

- Reading a meter photo to fill in the number, with the person confirming it.
- An optional overnight reminder to take the second reading.
- Letting a user enter tiered rates and a sewer charge from their own bill.

## Limits

- It measures water passing the meter while none is used on purpose; an ice maker, a water softener or a shared meter will read as a leak.
- It is only as fine as the step the person can read, and cannot know if a meter under-registers very low flows.
- The yearly figure assumes the leak runs at the measured rate all year.
- One rate only; the default rate is a sample, not any city's tariff.
- Drip sizes vary; the check order uses typical published figures and is a starting point, not a diagnosis.
- Readings stay in the browser on that device; nothing is sent anywhere, including to the landlord.

## Third-party software

React and React DOM (MIT), Motion (MIT), one React Bits component (CountUp, MIT with Commons Clause, used inside the app with its notice kept), and the Space Grotesk, DM Sans and JetBrains Mono fonts (SIL Open Font License 1.1).
Development tools are listed in the README; full notices are in `THIRD_PARTY_NOTICES.md`.
The demo video's narration voice is ElevenLabs text-to-speech reading a script written for this project, and its opening image of Rosa (a made-up scenario, not a real person) was made with Higgsfield.

## Built with

react, typescript, vite, motion, react-bits, vitest, testing-library, playwright, github-actions, github-pages

## Try it out

- Live: https://bananatruck.github.io/leak-clock/
- Code: https://github.com/bananatruck/leak-clock
