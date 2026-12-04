import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  ArrowUpRight,
  AudioLines,
  BrainCircuit,
  Code2,
  Github,
  HeartPulse,
  Linkedin,
  Mail,
  Menu,
  ShoppingBag,
  Sparkles,
  UsersRound,
  X,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import workspaceImage from "@/assets/developer-workspace.webp";

const navigation = [
  { label: "Home", id: "home" },
  { label: "About", id: "about" },
  { label: "Skills", id: "skills" },
  { label: "Work", id: "work" },
  { label: "Contact", id: "contact" },
];

const skills = [
  { name: "Python & Django / DRF", value: 90, icon: Code2 },
  { name: "Celery, Redis & PostgreSQL", value: 85, icon: Activity },
  { name: "AI Integration (Groq API, Whisper)", value: 85, icon: BrainCircuit },
  { name: "React, Next.js & Tailwind CSS", value: 75, icon: Sparkles },
];

const projects: {
  name: string;
  stack: string;
  description: string;
  kind: string;
  icon: LucideIcon;
  href?: string;
}[] = [
  {
    name: "AsyncPulse",
    stack: "Django 5 · Celery 5 · Redis · PostgreSQL",
    description: "An asynchronous task engine for dependable background work.",
    kind: "asyncpulse",
    icon: Activity,
    href: "https://async-pulse.vercel.app",
  },
  {
    name: "SonicText AI",
    stack: "Groq API · Whisper",
    description: "A focused studio for transcribing audio and video.",
    kind: "sonictext",
    icon: AudioLines,
    href: "https://groq-magic-talk.lovable.app",
  },
  {
    name: "Remote Hiring Platform",
    stack: "Analytics · Search · Stripe · RAG",
    description: "A remote recruitment platform with smarter discovery and invoicing.",
    kind: "hiring",
    icon: UsersRound,
    href: "https://remotehirring.com",
  },
  {
    name: "PakMart",
    stack: "React · TypeScript · Tailwind · Supabase",
    description: "A modern online storefront built for everyday shopping.",
    kind: "pakmart",
    icon: ShoppingBag,
    href: "https://pakmartcom.lovable.app",
  },
  {
    name: "SmartMedic AI",
    stack: "AI · Medical imaging",
    description: "An AI-powered web tool for X-ray analysis.",
    kind: "smartmedic",
    icon: HeartPulse,
    href: "https://smartmedic-2.preview.emergentagent.com",
  },
  {
    name: "AI Suite",
    stack: "Big Binary Tech · AI applications",
    description: "Media transcriber, coding assistant, virtual doctor, tutor, and image generator.",
    kind: "aisuite",
    icon: BrainCircuit,
  },
];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Waqas Ayub | Python & AI Developer" },
      {
        name: "description",
        content:
          "Portfolio of Waqas Ayub, a Python and AI developer building backend systems, asynchronous task engines, and practical AI-integrated applications.",
      },
      { property: "og:title", content: "Waqas Ayub | Python & AI Developer" },
      {
        property: "og:description",
        content:
          "Backend systems, asynchronous task engines, and practical AI-integrated applications by Waqas Ayub.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Portfolio,
});

function Portfolio() {
  const [activeSection, setActiveSection] = useState("home");
  const [menuOpen, setMenuOpen] = useState(false);
  const [contactStatus, setContactStatus] = useState("");

  useEffect(() => {
    const sections = navigation
      .map(({ id }) => document.getElementById(id))
      .filter((section): section is HTMLElement => section !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        const current = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (current?.target instanceof HTMLElement) setActiveSection(current.target.id);
      },
      { rootMargin: "-28% 0px -58% 0px", threshold: [0, 0.15, 0.5, 0.8] },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  function handleContactSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = formData.get("name");
    const email = formData.get("email");
    const message = formData.get("message");

    if (typeof name !== "string" || typeof email !== "string" || typeof message !== "string") {
      return;
    }

    const subject = encodeURIComponent(`Portfolio enquiry from ${name.trim()}`);
    const body = encodeURIComponent(`${message.trim()}\n\nFrom: ${name.trim()} <${email.trim()}>`);
    setContactStatus("Your email app is opening with your message ready to send.");
    window.location.href = `mailto:waqasayub793@gmail.com?subject=${subject}&body=${body}`;
  }

  return (
    <div className="portfolio-site">
      <header className="site-header">
        <div className="site-header__inner">
          <a className="wordmark" href="#home" onClick={() => setMenuOpen(false)}>
            Waqas<span>.</span>
          </a>
          <Button
            className="menu-toggle"
            variant="ghost"
            size="icon"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
            aria-controls="site-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X /> : <Menu />}
          </Button>
          <nav
            id="site-navigation"
            className={`site-nav${menuOpen ? " site-nav--open" : ""}`}
            aria-label="Main navigation"
          >
            {navigation.map((item) => (
              <a
                key={item.id}
                className={`site-nav__link${activeSection === item.id ? " is-active" : ""}`}
                href={`#${item.id}`}
                aria-current={activeSection === item.id ? "location" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <main>
        <section className="hero-section page-section" id="home" aria-labelledby="hero-title">
          <div className="content-width hero-section__inner">
            <div className="hero-copy">
              <p className="eyebrow">Python <span>·</span> AI <span>·</span> Backend</p>
              <h1 className="hero-title" id="hero-title">
                <span>Hi,</span>
                <span>
                  I&apos;m <span className="text-brand">Waqas</span>
                </span>
                <span className="hero-title__role">Python &amp; AI Developer</span>
              </h1>
              <Button asChild size="lg" className="hero-cta">
                <a href="#contact">
                  Contact <ArrowUpRight aria-hidden="true" />
                </a>
              </Button>
              <SocialLinks />
            </div>
            <div className="hero-art" role="img" aria-label="Illustrated portrait placeholder for Waqas Ayub">
              <div className="hero-art__blob">
                <div className="hero-art__portrait">
                  <span className="portrait-head" />
                  <span className="portrait-body" />
                  <span className="portrait-monogram">W</span>
                </div>
              </div>
              <span className="hero-art__spark hero-art__spark--one" />
              <span className="hero-art__spark hero-art__spark--two" />
              <span className="hero-art__caption">WA<span>/</span>01</span>
            </div>
          </div>
          <a className="hero-scroll" href="#about" aria-label="Scroll to About">
            <span />
          </a>
        </section>

        <section className="page-section section-about" id="about" aria-labelledby="about-title">
          <div className="content-width">
            <SectionHeading id="about-title">About</SectionHeading>
            <div className="about-grid">
              <div className="about-portrait" role="img" aria-label="Waqas Ayub portrait placeholder">
                <div className="about-portrait__frame">
                  <span className="about-portrait__orbit" />
                  <span className="about-portrait__head" />
                  <span className="about-portrait__shoulders" />
                  <span className="about-portrait__initials">WA</span>
                  <span className="about-portrait__index">PYTHON / AI</span>
                </div>
              </div>
              <div className="about-copy">
                <p className="eyebrow">A little about me</p>
                <h3>I&apos;m Waqas Ayub</h3>
                <p>
                  BS Computer Science graduate and Certified Python Specialist (Certiport / Pearson
                  VUE). Completed the NAVTTC-sponsored Advanced Python Programming &amp; Applications
                  course at Arfa Karim Technology Incubator and a technical internship at Big Binary
                  Tech. Experienced in building backend systems, asynchronous task engines, and
                  practical AI-integrated web applications.
                </p>
                <a className="text-link" href="#work">
                  Explore my work <ArrowUpRight aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="page-section section-skills" id="skills" aria-labelledby="skills-title">
          <div className="content-width">
            <SectionHeading id="skills-title">Skills</SectionHeading>
            <div className="skills-grid">
              <div className="skills-copy">
                <p className="eyebrow">What I work with</p>
                <h3>Professional skills</h3>
                <p className="skills-intro">
                  Hands-on experience developing scalable backend APIs, asynchronous job queues,
                  databases, and AI-powered applications.
                </p>
                <div className="skill-list">
                  {skills.map((skill) => {
                    const SkillIcon = skill.icon;
                    return (
                      <div className="skill-row" key={skill.name}>
                        <div className="skill-row__top">
                          <span className="skill-row__name">
                            <SkillIcon aria-hidden="true" />
                            {skill.name}
                          </span>
                          <span className="skill-row__value">{skill.value}%</span>
                        </div>
                        <div
                          className="skill-track"
                          role="progressbar"
                          aria-label={skill.name}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={skill.value}
                        >
                          <span className={`skill-track__fill skill-track__fill--${skill.value}`} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="workspace-photo-wrap">
                <img
                  className="workspace-photo"
                  src={workspaceImage}
                  alt="Laptop with code open on a bright developer workspace"
                  loading="lazy"
                />
                <div className="workspace-caption">
                  <span className="workspace-caption__dot" />
                  Building ideas into software
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="page-section section-work" id="work" aria-labelledby="work-title">
          <div className="content-width">
            <SectionHeading id="work-title">Work</SectionHeading>
            <div className="project-grid">
              {projects.map((project, index) => {
                const ProjectIcon = project.icon;
                return (
                  <article className="project-card" key={project.name}>
                    <div className={`project-card__preview project-card__preview--${project.kind}`}>
                      <div className="preview-window" aria-hidden="true">
                        <div className="preview-window__top">
                          <i /> <i /> <i />
                          <span>{project.kind}.app</span>
                        </div>
                        <div className="preview-window__body">
                          <div className="preview-window__rail">
                            <span /> <span /> <span />
                          </div>
                          <div className="preview-window__panel">
                            <ProjectIcon className="preview-window__icon" />
                            <div className="preview-window__lines">
                              <span /> <span /> <span />
                            </div>
                            <div className="preview-window__chart">
                              <i /> <i /> <i /> <i /> <i /> <i />
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="project-card__overlay">
                        <span className="project-card__overlay-title">{project.name}</span>
                        <span className="project-card__overlay-stack">{project.stack}</span>
                        {project.href ? (
                          <span className="project-card__overlay-action">
                            View project <ArrowUpRight aria-hidden="true" />
                          </span>
                        ) : null}
                      </div>
                      <span className="project-card__number">0{index + 1}</span>
                    </div>
                    <div className="project-card__details">
                      <div className="project-card__title-row">
                        <h3>{project.name}</h3>
                        {project.href ? (
                          <a
                            className="project-card__link"
                            href={project.href}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Open ${project.name}`}
                          >
                            <ArrowUpRight aria-hidden="true" />
                          </a>
                        ) : null}
                      </div>
                      <p className="project-card__stack">{project.stack}</p>
                      <p className="project-card__description">{project.description}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="page-section section-contact" id="contact" aria-labelledby="contact-title">
          <div className="content-width">
            <SectionHeading id="contact-title">Contact</SectionHeading>
            <div className="contact-intro">
              <p>Have a project in mind? Let&apos;s talk.</p>
              <a href="mailto:waqasayub793@gmail.com">waqasayub793@gmail.com</a>
            </div>
            <form className="contact-form" onSubmit={handleContactSubmit}>
              <label className="form-field">
                <span>Name</span>
                <input autoComplete="name" name="name" placeholder="Your name" required />
              </label>
              <label className="form-field">
                <span>Email</span>
                <input
                  autoComplete="email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  required
                />
              </label>
              <label className="form-field">
                <span>Message</span>
                <textarea name="message" placeholder="Tell me a little about it..." rows={5} required />
              </label>
              <div className="contact-form__bottom">
                <p className="contact-form__status" role="status" aria-live="polite">
                  {contactStatus}
                </p>
                <Button type="submit" size="lg" className="send-button">
                  Send <ArrowUpRight aria-hidden="true" />
                </Button>
              </div>
            </form>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <a className="site-footer__wordmark" href="#home">
          Waqas<span>.</span>
        </a>
        <p>Python &amp; AI Developer</p>
        <SocialLinks footer />
        <small>© 2026 Waqas Ayub. All rights reserved</small>
      </footer>
    </div>
  );
}

function SectionHeading({ id, children }: { id: string; children: string }) {
  return (
    <div className="section-heading">
      <h2 id={id}>{children}</h2>
      <span />
    </div>
  );
}

function SocialLinks({ footer = false }: { footer?: boolean }) {
  const links: { label: string; href: string; icon: LucideIcon }[] = [
    { label: "GitHub", href: "https://github.com/waqas-ayub", icon: Github },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/waqas-ai-dev", icon: Linkedin },
    { label: "Email", href: "mailto:waqasayub793@gmail.com", icon: Mail },
  ];

  return (
    <div className={`social-links${footer ? " social-links--footer" : ""}`}>
      {links.map(({ label, href, icon: Icon }) => (
        <a
          className="social-link"
          href={href}
          key={label}
          aria-label={label}
          title={label}
          target={href.startsWith("https:") ? "_blank" : undefined}
          rel={href.startsWith("https:") ? "noreferrer" : undefined}
        >
          <Icon aria-hidden="true" />
        </a>
      ))}
    </div>
  );
}
