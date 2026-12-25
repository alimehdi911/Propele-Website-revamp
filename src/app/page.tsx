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
      <Header />
      <main id="main">
        <div className="journey" id="top">
          <section className="hero">
            <p className="eyebrow">Markham, Ontario</p>
            <h1>
              Turning ambitious ideas into powerful <span>digital experiences.</span>
            </h1>
            <p className="lede">
              From custom software and mobile applications to intelligent AI solutions, Propele helps businesses build, modernise and scale with confidence.
            </p>
            <div className="actions">
              <a className="btn" href="#contact">
                Let&apos;s Build Something
              </a>
              <a className="btn ghost" href="#work">
                Explore Our Work
              </a>
            </div>
          </section>

          <aside className="scene-dock" aria-label="Miniature Niagara Falls on a phone">
            <div className="scene-frame">
              <SceneCanvas />
            </div>
          </aside>
        </div>

        <WorkSection />
        <ServicesSection />
        <HowWeWorkSection />
        <WhySection />

        <section className="night" id="contact">
          <div className="aurora" aria-hidden="true" />
          <div className="wrap">
            <p className="eyebrow">Night</p>
            <h2>Let&apos;s create what&apos;s next.</h2>
            <p className="lede">Have an idea, a challenge or a vision worth building? Let&apos;s turn it into something extraordinary.</p>
            <div className="actions">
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
