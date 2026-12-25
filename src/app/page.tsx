import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { ScrollExperience } from "@/components/animations/ScrollExperience";
import { SceneCanvas } from "@/components/hero/SceneCanvas";
import { HowWeWorkSection } from "@/components/sections/HowWeWorkSection";
import { ServicesSection } from "@/components/sections/ServicesSection";
import { WhySection } from "@/components/sections/WhySection";
import { WorkSection } from "@/components/sections/WorkSection";
import { contact } from "@/lib/content";

export default function Home() {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <ScrollExperience />

      {/* Persistent continuous 3D Niagara Falls + Smartphone viewport */}
      <div className="scene-viewport" aria-hidden="true">
        <SceneCanvas />
      </div>

      <Header />
      <main id="main" className="journey-main">
        {/* Stage 1 — MORNING / HERO */}
        <section className="hero-stage" id="top">
          <div className="wrap hero-grid">
            <div className="hero-copy">
              <p className="eyebrow" data-hero-intro>
                Markham, Ontario
              </p>
              <h1 data-hero-intro>
                Turning ambitious ideas into powerful <span>digital experiences.</span>
              </h1>
              <p className="lede" data-hero-intro>
                From custom software and mobile applications to intelligent AI solutions, Propele helps businesses build, modernise and scale with confidence.
              </p>
              <div className="actions" data-hero-intro>
                <a className="btn" href="#contact">
                  Let&apos;s Build Something
                </a>
                <a className="btn ghost" href="#work">
                  Explore Our Work
                </a>
              </div>
            </div>
            <div className="hero-spacer" aria-hidden="true" />
          </div>
        </section>

        {/* Stage 2 — NOON / SERVICES */}
        <ServicesSection />

        {/* Stage 3 — AFTERNOON / PROCESS */}
        <HowWeWorkSection />

        {/* Stage 4 — EVENING / PORTFOLIO */}
        <WorkSection />

        {/* Stage 5 — TWILIGHT / WHY PROPELE */}
        <WhySection />

        {/* Stage 6 — NIGHT / AURORA FINAL CTA */}
        <section className="night" id="contact">
          <div className="aurora" aria-hidden="true" />
          <div className="wrap night-inner">
            <p className="eyebrow" data-reveal>
              Night
            </p>
            <h2 data-reveal>Let&apos;s create what&apos;s next.</h2>
            <p className="lede" data-reveal>
              Have an idea, a challenge or a vision worth building? Let&apos;s turn it into something extraordinary.
            </p>
            <div className="actions" data-reveal>
              <a className="btn" href={`mailto:${contact.email}`}>
                Talk to Our Team
              </a>
              <a className="btn ghost" href="#services">
                Explore Our Services
              </a>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
