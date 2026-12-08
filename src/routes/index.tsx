import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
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
import { supabase } from "@/integrations/supabase/client";
import workspaceImage from "@/assets/developer-workspace.webp";
import { getPortfolioContent } from "@/lib/admin.functions";
import type { PortfolioContent, SocialLinks as PortfolioSocialLinks } from "@/lib/portfolio-data";

const navigation = [
  { label: "Home", id: "home" },
  { label: "About", id: "about" },
  { label: "Skills", id: "skills" },
  { label: "Work", id: "work" },
  { label: "Contact", id: "contact" },
];

const portfolioIcons: Record<string, LucideIcon> = {
  Activity,
  AudioLines,
  BrainCircuit,
  Code2,
  HeartPulse,
  ShoppingBag,
  Sparkles,
  UsersRound,
};

export const Route = createFileRoute("/")({
  loader: () => getPortfolioContent(),
  head: ({ loaderData }) => {
    const name = loaderData?.profile.name ?? "Waqas Ayub";
    const role = loaderData?.profile.roleSubtitle ?? "Python & AI Developer";
    const description = `Portfolio of ${name}, a ${role} building backend systems, asynchronous task engines, and practical AI-integrated applications.`;
    const photoUrl = loaderData?.profile.photoDisplayUrl ?? "";
    const meta = [
      { title: `${name} | ${role}` },
      { name: "description", content: description },
      { property: "og:title", content: `${name} | ${role}` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ];
    if (photoUrl.startsWith("https://")) {
      meta.push({ property: "og:image", content: photoUrl }, { name: "twitter:image", content: photoUrl });
    }
    return { meta };
  },
  component: Portfolio,
});

function Portfolio() {
  const { profile, skills, projects } = Route.useLoaderData() as PortfolioContent;
  const [activeSection, setActiveSection] = useState("home");
  const [menuOpen, setMenuOpen] = useState(false);
  const [contactStatus, setContactStatus] = useState("");
  const [sending, setSending] = useState(false);
  const nameParts = profile.name.trim().split(/\s+/);
  const firstName = nameParts[0] || profile.name;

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

  async function handleContactSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = formData.get("name");
    const email = formData.get("email");
    const message = formData.get("message");

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof message !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !message.trim()
    ) {
      return;
    }

    setSending(true);
    setContactStatus("");
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();
    const { error } = await supabase.from("contact_messages").insert({
      name: cleanName,
      email: cleanEmail,
      message: cleanMessage,
    });
    if (error) {
      setContactStatus("Your message could not be saved. Please try again or email directly.");
      setSending(false);
      return;
    }
    const subject = encodeURIComponent(`Portfolio enquiry from ${cleanName}`);
    const body = encodeURIComponent(`${cleanMessage}\n\nFrom: ${cleanName} <${cleanEmail}>`);
    setContactStatus("Message saved. Your email app is opening with a copy ready to send.");
    setSending(false);
    window.location.href = `mailto:${profile.socialLinks.email}?subject=${subject}&body=${body}`;
  }

  return (
    <div className="portfolio-site">
      <header className="site-header">
        <div className="site-header__inner">
          <a className="wordmark" href="#home" onClick={() => setMenuOpen(false)}>
            {firstName}<span>.</span>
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
                  I&apos;m <span className="text-brand">{firstName}</span>
                </span>
                <span className="hero-title__role">{profile.roleSubtitle}</span>
              </h1>
              <div className="hero-actions">
                <Button asChild size="lg" className="hero-cta">
                  <a href="#contact">
                    Contact <ArrowUpRight aria-hidden="true" />
                  </a>
                </Button>
                {profile.resumeUrl ? (
                  <Button asChild size="lg" variant="outline" className="resume-cta">
                    <a href={profile.resumeUrl} target="_blank" rel="noreferrer">
                      Resume <ArrowUpRight aria-hidden="true" />
                    </a>
                  </Button>
                ) : null}
              </div>
              <SocialLinks links={profile.socialLinks} />
            </div>
            <div className="hero-art" role="img" aria-label={`Portrait of ${profile.name}`}>
              <div className={`hero-art__blob${profile.photoDisplayUrl ? " hero-art__blob--photo" : ""}`}>
                {profile.photoDisplayUrl ? (
                  <img className="hero-art__photo" src={profile.photoDisplayUrl} alt="" />
                ) : (
                  <div className="hero-art__portrait">
                    <span className="portrait-head" />
                    <span className="portrait-body" />
                    <span className="portrait-monogram">{firstName.slice(0, 1).toUpperCase()}</span>
                  </div>
                )}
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
              <div className="about-portrait" role="img" aria-label={`Portrait of ${profile.name}`}>
                <div className={`about-portrait__frame${profile.photoDisplayUrl ? " about-portrait__frame--photo" : ""}`}>
                  {profile.photoDisplayUrl ? (
                    <img className="about-portrait__image" src={profile.photoDisplayUrl} alt="" />
                  ) : (
                    <>
                      <span className="about-portrait__orbit" />
                      <span className="about-portrait__head" />
                      <span className="about-portrait__shoulders" />
                      <span className="about-portrait__initials">{profile.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase()}</span>
                    </>
                  )}
                  <span className="about-portrait__index">{profile.roleSubtitle}</span>
                </div>
              </div>
              <div className="about-copy">
                <p className="eyebrow">A little about me</p>
                <h3>I&apos;m {profile.name}</h3>
                <p>{profile.aboutBio}</p>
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
                    const SkillIcon = portfolioIcons[skill.icon] ?? Code2;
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
                          <span className="skill-track__fill" style={{ width: `${skill.value}%` }} />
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
                const ProjectIcon = portfolioIcons[project.icon] ?? Code2;
                return (
                  <article className="project-card" key={project.name}>
                    <div className={`project-card__preview project-card__preview--${project.kind}`}>
                      {project.displayImageUrl ? (
                        <img className="project-preview-image" src={project.displayImageUrl} alt={`${project.name} project preview`} loading="lazy" />
                      ) : (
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
                      )}
                      <div className="project-card__overlay">
                        <span className="project-card__overlay-title">{project.name}</span>
                        <span className="project-card__overlay-stack">{project.stack}</span>
                        {project.liveUrl ? (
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
                        <div className="project-card__links">
                          {project.liveUrl ? (
                            <a className="project-card__link" href={project.liveUrl} target="_blank" rel="noreferrer" aria-label={`Open ${project.name} live site`}>
                              <ArrowUpRight aria-hidden="true" />
                            </a>
                          ) : null}
                          {project.githubUrl ? (
                            <a className="project-card__link" href={project.githubUrl} target="_blank" rel="noreferrer" aria-label={`Open ${project.name} on GitHub`}>
                              <Github aria-hidden="true" />
                            </a>
                          ) : null}
                        </div>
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
              <a href={`mailto:${profile.socialLinks.email}`}>{profile.socialLinks.email}</a>
            </div>
            <form className="contact-form" onSubmit={handleContactSubmit}>
              <label className="form-field">
                <span>Name</span>
                <input autoComplete="name" name="name" placeholder="Your name" maxLength={120} required />
              </label>
              <label className="form-field">
                <span>Email</span>
                <input
                  autoComplete="email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  maxLength={320}
                  required
                />
              </label>
              <label className="form-field">
                <span>Message</span>
                <textarea name="message" placeholder="Tell me a little about it..." rows={5} maxLength={5000} required />
              </label>
              <div className="contact-form__bottom">
                <p className="contact-form__status" role="status" aria-live="polite">
                  {contactStatus}
                </p>
                <Button type="submit" size="lg" className="send-button" disabled={sending}>
                  {sending ? "Saving…" : "Send"} <ArrowUpRight aria-hidden="true" />
                </Button>
              </div>
            </form>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <a className="site-footer__wordmark" href="#home">
          {firstName}<span>.</span>
        </a>
        <p>{profile.roleSubtitle}</p>
        <SocialLinks links={profile.socialLinks} footer />
        <small>© 2026 {profile.name}. All rights reserved</small>
        <Link className="site-footer__admin-link" to="/admin">Admin</Link>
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

function SocialLinks({ links, footer = false }: { links: PortfolioSocialLinks; footer?: boolean }) {
  const links: { label: string; href: string; icon: LucideIcon }[] = [
    { label: "GitHub", href: links.github, icon: Github },
    { label: "LinkedIn", href: links.linkedin, icon: Linkedin },
    { label: "Email", href: `mailto:${links.email}`, icon: Mail },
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
