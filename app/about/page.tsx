import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import Breadcrumbs from "@/components/Breadcrumbs";
import { getInstructors, getSiteStats } from "@/lib/api";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about Kigali Safety Academy's practical approach to occupational safety, first aid, fire safety, and workplace training.",
  alternates: { canonical: "/about" },
};

const values = [
  { title: "Practical first", text: "Every lesson should help someone do a real task more safely, not just pass a quiz." },
  { title: "Clear language", text: "We explain safety concepts in plain words, with examples that fit the workplace." },
  { title: "Shared responsibility", text: "Safety works best when workers, supervisors, and leaders learn together." },
  { title: "Continuous improvement", text: "We review our content and invite feedback so the training stays useful." },
];

const approach = [
  { title: "Understand the work", text: "We start with the tasks, environment, and people involved—not a generic checklist." },
  { title: "Focus on decisions", text: "Training highlights the choices that prevent incidents: planning, communication, and early action." },
  { title: "Make it memorable", text: "Short modules, practical prompts, and scenario questions help learners retain what matters." },
  { title: "Support follow-through", text: "Practical resources help teams keep the conversation going after the training ends." },
];

export default async function AboutPage() {
  const [instructors, stats] = await Promise.all([getInstructors(), getSiteStats()]);

  return (
    <main>
      <PageHero
        eyebrow="ABOUT THE ACADEMY"
        title="Practical safety learning, built for real workplaces"
        intro="Kigali Safety Academy helps individuals and organizations build the knowledge and habits that prevent harm at work. We focus on clear explanation, practical examples, and training that people can use straight away."
        actions={
          <>
            <Link className="button button-orange" href="/courses">Explore courses</Link>
            <Link className="button button-blue" href="/contact">Talk to the team</Link>
          </>
        }
        meta={
          <ul className="hero-stat-list">
            {stats.slice(0, 3).map((stat) => (
              <li key={stat.label}><strong>{stat.value}</strong><span>{stat.label}</span></li>
            ))}
          </ul>
        }
      />
      <Breadcrumbs items={[{ label: "About" }]} />

      <section className="site-container page-section about-history" id="history" aria-labelledby="history-title">
        <div className="history-layout">
          <div className="history-story">
            <span className="eyebrow">SINCE 2018</span>
            <h2 id="history-title">Our History</h2>
            <p className="history-subtitle">The Beginning of a Vision to Improve Workplace Safety and Health in Rwanda</p>
            <p>Kigali Safety Academy (KSA) is a Rwandan occupational safety and health training institution established with a vision of promoting safer workplaces, developing competent safety professionals, and supporting organisations in strengthening their workplace safety and health practices.</p>
            <p>The Academy traces its roots to Global Construction Safety, established on 13 July 2018. Building on this foundation, Kigali Safety Academy Ltd was officially registered with the Rwanda Development Board (RDB) on 13 May 2020.</p>
            <p>At the time of its registration, KSA pioneered the formal establishment of an institution dedicated to providing occupational safety and health training in Rwanda. It was the first institution registered with RDB specifically to provide occupational safety and health training, marking an important milestone in the development of professional safety training in the country.</p>

            <h3>Why Kigali Safety Academy Was Established</h3>
            <p>The establishment of Kigali Safety Academy was inspired by the growing need for competent occupational safety and health professionals and the challenges surrounding workplace inspections, occupational accidents, and the practical implementation of workplace safety requirements.</p>
            <p>Recognising the gap between workplace safety requirements and their effective implementation, the Academy took the initiative to make professional safety knowledge and practical skills more accessible. Its purpose was not only to provide training but also to contribute to the development of a workforce capable of identifying workplace hazards, preventing occupational accidents, and supporting employers in fulfilling their safety and health responsibilities.</p>
            <p>Since its establishment, KSA has worked to assist employers and organisations across Rwanda in accessing qualified safety professionals through professional training, skills development, and workplace safety and health support.</p>

            <h3>Leadership and Founder&apos;s Vision</h3>
            <p>Kigali Safety Academy was founded by Fredson Niyoniringiye, an occupational safety and health professional whose career in the Health and Safety (HSE) field began in 2014.</p>
            <p>His professional experience, combined with his interest in addressing workplace safety challenges, inspired him to establish an institution that would share practical knowledge, develop competent professionals, and make a meaningful contribution to improving workplace safety and health in Rwanda.</p>
            <p>Fredson has a professional background in occupational safety and health, supported by a Bachelor&apos;s Degree in Law and ongoing Master&apos;s studies in Public International Law. His multidisciplinary background brings together workplace safety, legal knowledge, regulatory compliance, and professional development.</p>
            <p>Through his leadership, the Academy has continued to promote practical safety training, professional competence, workplace inspections, accident prevention, and responsible safety management.</p>

            <h3>Our Growth and Continuing Contribution</h3>
            <p>Since 2020, Kigali Safety Academy has continued to grow its training programmes and professional services, reaching individuals and organisations from different sectors of the economy.</p>
            <p>Its areas of engagement include construction, infrastructure, manufacturing, hospitality, transport, and other industries where effective occupational safety and health management is essential.</p>
            <p>Beyond training, KSA provides workplace safety and health consultancy, construction project safety management, facility safety support, safety assessments, and other professional services aimed at helping organisations create and maintain safer working environments.</p>
            <p>With more than 500 individuals trained since its establishment, the Academy remains committed to expanding access to occupational safety and health knowledge and developing competent safety practitioners.</p>

            <h3>Looking Ahead</h3>
            <p>Today, Kigali Safety Academy continues to build on the vision that inspired its establishment: making workplaces safer through knowledge, practical skills, and professional competence.</p>
            <p>As a pioneer in occupational safety and health training in Rwanda, KSA remains committed to supporting employers, organisations, and individuals while contributing to the advancement of occupational safety and health standards in Rwanda and the wider East African region.</p>
            <p className="history-signoff">Kigali Safety Academy – Empowering Safe Workplaces.</p>
          </div>

          <aside className="history-aside" aria-label="Kigali Safety Academy history highlights">
            <div className="history-milestones">
              <span>KEY MILESTONES</span>
              <h3>A growing safety legacy</h3>
              <ol>
                <li>
                  <strong>2018</strong>
                  <span>Global Construction Safety established on 13 July.</span>
                </li>
                <li>
                  <strong>2020</strong>
                  <span>Kigali Safety Academy Ltd registered with the Rwanda Development Board on 13 May.</span>
                </li>
                <li>
                  <strong>500+</strong>
                  <span>Individuals trained since establishment.</span>
                </li>
              </ol>
            </div>
            <div className="history-founder">
              <span className="history-founder-mark" aria-hidden="true">FN</span>
              <div>
                <strong>Fredson Niyoniringiye</strong>
                <span>Founder · HSE professional since 2014</span>
              </div>
            </div>
            <div className="history-tagline">
              Empowering Safe Workplaces.
              <span>Kigali Safety Academy</span>
            </div>
          </aside>
        </div>
      </section>

      <section className="site-container page-section about-intro">
        <div>
          <span className="eyebrow">WHY WE EXIST</span>
          <h2>Safety knowledge should be accessible and useful.</h2>
          <p>Workplace injuries are not inevitable. Many are prevented by simple things done consistently: a clear plan, a short conversation about a hazard, a check that equipment is fit for use, and knowing what to do when something goes wrong.</p>
          <p>Our courses bring these ideas together in a format that fits around work. We write for people who need practical understanding—not just a certificate—and for organizations that want safety learning to be part of how they operate.</p>
          <p>Our learning approach combines theory and practice. We hold classroom sessions every Sunday, and we also provide practical learning in the field where learners visit real sites to gain hands-on experience.</p>
        </div>
        <div className="about-callout">
          <span className="eyebrow">OUR FOCUS</span>
          <h3>Learn well. Work safely.</h3>
          <p>Occupational safety, first aid, fire safety, construction, and lifting operations—taught with a workplace-first mindset.</p>
          <ul className="check-list">
            <li>Self-paced online learning</li>
            <li>Practical workshops and drills</li>
            <li>Training for individuals and teams</li>
            <li>Resources that support follow-through</li>
          </ul>
        </div>
      </section>

      <section className="site-container page-section delivery-information" aria-labelledby="delivery-information-title">
        <div className="delivery-info-card">
          <h2 id="delivery-information-title">Website Delivery Information</h2>
          <ul className="delivery-info-list">
            <li><strong>Long-term programmes:</strong> 3 months.</li>
            <li><strong>Short professional courses:</strong> 1–2 days.</li>
            <li><strong>Assessment:</strong> According to the relevant course requirements.</li>
            <li><strong>Certification:</strong> Upon successful completion of the applicable training and assessment.</li>
          </ul>
        </div>
      </section>

      <section className="band-soft" aria-labelledby="values-title">
        <div className="site-container page-section">
          <div className="section-head">
            <div>
              <span className="eyebrow">WHAT GUIDES US</span>
              <h2 id="values-title">Our values</h2>
              <p>Four principles shape how we design and deliver training.</p>
            </div>
          </div>
          <div className="card-grid four">
            {values.map((value, index) => (
              <article className="value-card" key={value.title}>
                <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <h3>{value.title}</h3>
                <p>{value.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="site-container page-section" id="approach" aria-labelledby="approach-title">
        <div className="section-head">
          <div>
            <span className="eyebrow">OUR APPROACH</span>
            <h2 id="approach-title">How we build a course</h2>
            <p>A simple learning design process that keeps the workplace at the centre.</p>
          </div>
        </div>
        <div className="approach-grid">
          {approach.map((item, index) => (
            <article className="approach-step" key={item.title}>
              <span className="approach-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="site-container page-section page-section-tight" id="instructors" aria-labelledby="instructors-title">
        <div className="section-head">
          <div>
            <span className="eyebrow">FACILITATORS</span>
            <h2 id="instructors-title">Meet the instructor team</h2>
            <p>Practical facilitators who work across online learning and hands-on sessions.</p>
          </div>
          <Link className="outline-button" href="/contact">Ask about a session</Link>
        </div>
        <div className="card-grid four">
          {instructors.map((instructor) => (
            <article className="instructor-card" key={instructor.name}>
              <div className="instructor-avatar" aria-hidden="true">{instructor.initials}</div>
              <h3>{instructor.name}</h3>
              <span className="instructor-role">{instructor.role}</span>
              <p>{instructor.bio}</p>
              <span className="instructor-focus">{instructor.focus}</span>
            </article>
          ))}
        </div>
      </section>

      <section className="site-container community-strip">
        <div className="community-copy">
          <span className="eyebrow">LEARNING PARTNERSHIPS</span>
          <h2>Stronger training through collaboration.</h2>
          <p>We work with employers, training providers, schools, and community organizations to make practical safety learning more accessible.</p>
          <Link href="/partnerships" className="text-link">Explore partnerships <span aria-hidden="true">›</span></Link>
        </div>
        <img src="/assets/kigali-safety-academy-logo.webp" alt="Kigali Safety Academy shield logo" width="88" height="88" />
      </section>

      <section className="site-container cta-inline-band">
        <div>
          <h2>Ready to start learning?</h2>
          <p>Browse the catalog or ask us to help you choose a course for your role.</p>
        </div>
        <Link className="button button-orange" href="/courses">View courses <span aria-hidden="true">›</span></Link>
      </section>
    </main>
  );
}
