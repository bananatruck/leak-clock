# Leak Clock - Devpost text

## Title

Leak Clock

## Tagline

Two water meter readings in, gallons a year out, with every step of the arithmetic on screen.

## Environmental benefit, first

Leak Clock turns a hidden household water leak into a measured number of gallons a year, so it gets found, fixed and checked.
For the bundled sample readings, the app shows 4,818 gallons a year passing the meter while no water is used (between 4,380 and 5,256, given the meter's 0.1 gallon step).
After the repair, the same test run again shows how much less water passes: for the sample, a meter that holds still for 2 hours means at least 3,900 gallons a year less (4,380 - 438 = 3,942, rounded down).
The app reports a reduction only when the meter can show one; otherwise it says "this meter cannot show a reduction yet".
Every number here is the app's arithmetic on sample readings, labelled as a sample in the app, and pinned by a test; it is not a claim about water anyone has saved.

## The problem

A water bill goes up and the person paying it cannot see inside the walls or the toilet tank.
Renters especially have to convince someone else that there is a leak before anything is fixed.
The standard first check needs no tools: read the water meter, use no water for a while, and read it again.
But two raw meter numbers do not say how big the leak is, what it costs, whether the meter could even see it, what to check first, or whether the repair worked.

Scenario: Rosa is a made-up renter in Long Beach whose water bill jumped while nothing at home changed.
At 9 pm her meter reads 18,402.3 gallons; after two hours with no water used it reads 18,403.4.
Leak Clock shows the sum: 1.1 gallons in 2 hours is 13.2 gallons a day, 4,818 gallons a year.
Her dye test turns the toilet bowl blue, and she pastes the worked sum into a message to her landlord.
After the repair she runs the test again, and the app compares the two tests.
Her readings are the app's sample readings.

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
  If the meter moved at all, it also quotes the EPA: "If the meter changes at all, you probably have a leak."
  A reported leak comes with its range.
- **Checks in a fixed order, with each one's share.** The toilet dye test, faucet drip counts and showerhead drip counts are listed in an order that follows published typical leak sizes, and a bar on each shows how much of the measured flow a typical leak of that kind would account for.
  The figures are quoted from the EPA, WSSC Water and the USGS, each shown with its link and the date it was read.
  Counted drips are converted to gallons and subtracted; a coloured bowl is reported as likely, never as a number.
  When more than a small toilet leak's 200 gallons a day is left, the verdict says so instead of claiming the toilet covers all of it.
- **Before and after the repair.** A leak result offers "Test again after the repair".
  The app keeps the first test, and once the second is done it subtracts the most the leak could be after from the least it could have been before.
  It shows a number only when that is above zero.
  From the sample, one click fills in a labelled sample test after the repair, so the comparison can be seen at once.
  This is in the app; the demo video predates it.
- **Context, kept apart.** The landing page quotes two EPA figures as context, in a block labelled "Context, not a result of this app": "The average household's leaks can account for more than 9,300 gallons of water wasted every year and nine percent of homes have leaks that waste 50 gallons or more per day." and "Household leaks can waste nearly 1 trillion gallons of water annually nationwide".
  They are never used in any calculation, and a test checks that.

## Expected environmental benefit

The judging criterion asks how clearly a project reduces resource use.
Leak Clock's answer is to make one household's leak measurable in gallons, so it gets found, fixed, and checked by the same person with the same meter.
It states the benefit only as what the user's own numbers show, never as savings achieved by anyone:

- For the bundled sample readings the app shows 4,818 gallons a year passing the meter that nobody uses, between 4,380 and 5,256 given the meter's 0.1 gallon step.
  Re-run: open the live site, or run `pnpm test` (the test "works the sample: 1.1 gal in 2 h is 13.2 gal a day and 4,818 gal a year" in `tests/core.test.ts`, and "reads the sample before test as 4,818 gal a year, between 4,380 and 5,256" in `tests/compare.test.ts`).
- Fixing a leak keeps that water in the supply, and the before and after comparison shows the reduction the meter can support.
  For the sample, a meter that holds still for 2 hours after the repair (at most 438 gallons a year) gives at least 3,900 gallons a year less.
  Re-run: the test "a meter that holds still for 2 h after the sample shows at least 3,900 gal a year less" in `tests/compare.test.ts`.
- When the meter cannot show a reduction, for example a test that moved two steps before and one step after, the app says so and gives no number (the test "gives no number when the before test moved two steps and the after test one").
- The worked sum, with both tests when there are two, is written to be pasted into a message to a landlord or utility, which is where a renter's fix actually starts.
- No claim is made about how many people will use it or how much water it will save in total; nothing like that has been measured.

For scale only, from the EPA, and not a claim about this app: "Overall, drinking water and wastewater systems account for approximately 2 percent of energy use in the United States, adding over 45 million tons of greenhouse gases annually." (EPA, Energy Efficiency for Water Utilities, https://www.epa.gov/sustainable-water-infrastructure/energy-efficiency-water-utilities, read 2026-12-10).

## Tools used

- React 19, TypeScript and Vite, as a static site on GitHub Pages with no server, account or key.
- All arithmetic lives in small pure modules (`src/core/`): reading parser, units, the meter test with its resolution rule, rate, checks and drip tally, the before and after comparison, and the worked sum.
- One React Bits component (CountUp, in roll mode) rolls the yearly figure into place like a meter wheel once typing pauses; it is off under reduced motion.
- Self-hosted fonts: Space Grotesk, DM Sans and JetBrains Mono.
- Tests: 86 Vitest tests in 6 files (`pnpm test`) and a 63-check browser smoke test of the production build at 1440 and 390 pixels wide plus a reduced-motion pass (`pnpm build && pnpm smoke`).
  GitHub Actions runs lint, type-check, tests, build and the smoke test on every push, and again before each deploy to GitHub Pages.
- Public reference pages: U.S. EPA WaterSense "Fix a Leak Week", WSSC Water "Save Water and Money - Repair Leaks!", USGS Water Science School drip calculator.
- Third-party software: React and React DOM (MIT), Motion (MIT), one React Bits component (CountUp, MIT with Commons Clause, used inside the app with its notice kept), and the three fonts (SIL Open Font License 1.1).
  Development tools are listed in the README; full notices are in `THIRD_PARTY_NOTICES.md`.
- The demo video's narration voice is ElevenLabs text-to-speech reading a script written for this project, and its opening image of Rosa (a made-up scenario, not a real person) was made with Higgsfield.

Built with: react, typescript, vite, motion, react-bits, vitest, testing-library, playwright, github-actions, github-pages

## Limitations

- It measures water passing the meter while none is used on purpose; an ice maker, a water softener or a shared meter will read as a leak.
- It is only as fine as the step the person can read, and cannot know if a meter under-registers very low flows.
- The yearly figure assumes the leak runs at the measured rate all year; toilet leaks often come and go.
- One rate only; the default rate is a sample, not any city's tariff.
- Drip sizes vary; the EPA and USGS figures imply different drip sizes, and the app says which one it uses.
- The check order follows typical published leak sizes; it is a starting point, not a diagnosis.
- The before and after comparison is only as fine as the two tests; a short second test often cannot show a reduction, and the app says so.
- Readings stay in the browser on that device; nothing is sent anywhere, including to the landlord.

## Team

Keshav Jindal, solo.
Leak Clock was built with AI coding agents he directed, during the event period; the first commit is from 2026-12-02.

## Links

- Demo video: https://youtu.be/u2MBoAtHt40
- Live site: https://bananatruck.github.io/leak-clock/
- Code: https://github.com/bananatruck/leak-clock
