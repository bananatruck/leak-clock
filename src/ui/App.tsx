import { CtaBand, Facts, Hero, HowItWorks, Limits, Proofs, SiteFooter, SiteHeader, WorkedExample } from './Landing.tsx'
import { Tool } from './Tool.tsx'

export function App() {
  return (
    <>
      <a className="skip" href="#app">
        Skip to the app
      </a>
      <SiteHeader />
      <main>
        <Hero />
        <Facts />
        <HowItWorks />
        <Proofs />
        <WorkedExample />
        <Tool />
        <Limits />
        <CtaBand />
      </main>
      <SiteFooter />
    </>
  )
}
