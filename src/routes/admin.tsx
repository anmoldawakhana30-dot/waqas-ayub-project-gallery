import { useEffect, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BriefcaseBusiness,
  Code2,
  Github,
  ImagePlus,
  Inbox,
  Linkedin,
  LogOut,
  Mail,
  Plus,
  Save,
  Settings2,
  ShieldCheck,
  Trash2,
  UserRound,
  Wrench,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  adminLogin,
  adminLogout,
  changeAdminPassword,
  deleteAdminMessage,
  getAdminMessages,
  getAdminPortfolio,
  saveAdminPortfolio,
  uploadAdminImage,
} from "@/lib/admin.functions";
import type {
  ContactMessage,
  PortfolioContent,
  PortfolioProject,
  PortfolioProfile,
  PortfolioSkill,
} from "@/lib/portfolio-data";

const supportedImageTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
type SupportedImageType = (typeof supportedImageTypes)[number];
type AdminTab = "profile" | "skills" | "projects" | "inbox" | "settings";
type UploadTarget = { kind: "profile" } | { kind: "project"; id: string };

const tabs: { id: AdminTab; label: string; icon: LucideIcon }[] = [
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "skills", label: "Skills", icon: Wrench },
  { id: "projects", label: "Projects", icon: BriefcaseBusiness },
  { id: "inbox", label: "Inbox", icon: Inbox },
  { id: "settings", label: "Settings", icon: Settings2 },
];

export const Route = createFileRoute("/admin")({
  loader: () => import("@/lib/admin.functions").then(({ getAdminStatus }) => getAdminStatus()),
  head: () => ({
    meta: [
      { title: "Admin | Waqas Ayub Portfolio" },
      { name: "description", content: "Manage Waqas Ayub's portfolio content and contact messages." },
      { property: "og:title", content: "Admin | Waqas Ayub Portfolio" },
      { property: "og:description", content: "Private portfolio editing and message inbox." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminRoute,
});

function AdminRoute() {
  const status = Route.useLoaderData();
  const router = useRouter();
  const login = useServerFn(adminLogin);
  const logout = useServerFn(adminLogout);
  const loadPortfolio = useServerFn(getAdminPortfolio);
  const loadMessages = useServerFn(getAdminMessages);
  const savePortfolio = useServerFn(saveAdminPortfolio);
  const uploadImage = useServerFn(uploadAdminImage);
  const removeMessage = useServerFn(deleteAdminMessage);
  const changePassword = useServerFn(changeAdminPassword);

  const [authenticated, setAuthenticated] = useState(status.unlocked);
  const [passwordChanged, setPasswordChanged] = useState(status.passwordChanged);
  const [activeTab, setActiveTab] = useState<AdminTab>("profile");
  const [portfolio, setPortfolio] = useState<PortfolioContent | null>(null);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [loadingData, setLoadingData] = useState(status.unlocked);
  const [busy, setBusy] = useState(false);
  const [loginPassword, setLoginPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!authenticated) {
      setLoadingData(false);
      return;
    }
    let active = true;
    setLoadingData(true);
    void Promise.all([loadPortfolio(), loadMessages({ data: { offset: 0 } })])
      .then(([content, inbox]) => {
        if (!active) return;
        setPortfolio(content);
        setMessages(inbox.messages);
        setHasMoreMessages(inbox.hasMore);
        setLoadingData(false);
      })
      .catch(() => {
        if (!active) return;
        setAuthenticated(false);
        setErrorMessage("Your admin session ended. Sign in again to continue.");
        setLoadingData(false);
      });
    return () => {
      active = false;
    };
  }, [authenticated, loadMessages, loadPortfolio]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setErrorMessage("");
    setNotice("");
    try {
      const result = await login({ data: { password: loginPassword } });
      if (!result.success) {
        setErrorMessage("That password did not match.");
        return;
      }
      setLoginPassword("");
      setAuthenticated(true);
      setLoadingData(true);
      await router.invalidate();
    } catch {
      setErrorMessage("Sign-in could not be completed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    try {
      await logout();
    } finally {
      setAuthenticated(false);
      setPortfolio(null);
      setMessages([]);
      setNotice("");
      setErrorMessage("");
      await router.invalidate();
    }
  }

  async function handleSavePortfolio() {
    if (!portfolio) return;
    setBusy(true);
    setErrorMessage("");
    setNotice("");
    try {
      await savePortfolio({ data: portfolio });
      setNotice("Saved. Your portfolio now shows these changes.");
    } catch {
      setErrorMessage("Your changes could not be saved. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleUpload(file: File, target: UploadTarget) {
    if (!supportedImageTypes.includes(file.type as SupportedImageType)) {
      setErrorMessage("Choose a JPEG, PNG, WEBP, or GIF image.");
      return;
    }
    if (file.size < 1 || file.size > 5_000_000) {
      setErrorMessage("Choose an image smaller than 5 MB.");
      return;
    }
    setBusy(true);
    setErrorMessage("");
    setNotice("");
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const result = await uploadImage({
        data: {
          contentType: file.type as SupportedImageType,
          base64: bytesToBase64(bytes),
          byteLength: bytes.length,
        },
      });
      setPortfolio((current) => {
        if (!current) return current;
        if (target.kind === "profile") {
          return {
            ...current,
            profile: {
              ...current.profile,
              photoUrl: "",
              photoPath: result.path,
              photoDisplayUrl: result.previewUrl,
            },
          };
        }
        return {
          ...current,
          projects: current.projects.map((project) =>
            project.id === target.id
              ? {
                  ...project,
                  imageUrl: "",
                  imagePath: result.path,
                  displayImageUrl: result.previewUrl,
                }
              : project,
          ),
        };
      });
      setNotice("Image uploaded. Save your changes to publish it.");
    } catch {
      setErrorMessage("The image could not be uploaded. Try another image.");
    } finally {
      setBusy(false);
    }
  }

  async function handleLoadMoreMessages() {
    setBusy(true);
    setErrorMessage("");
    try {
      const next = await loadMessages({ data: { offset: messages.length } });
      setMessages((current) => [...current, ...next.messages]);
      setHasMoreMessages(next.hasMore);
    } catch {
      setErrorMessage("More messages could not be loaded.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteMessage(id: string) {
    setBusy(true);
    setErrorMessage("");
    setNotice("");
    try {
      await removeMessage({ data: { id } });
      setMessages((current) => current.filter((message) => message.id !== id));
      setNotice("Message deleted.");
    } catch {
      setErrorMessage("This message could not be deleted.");
    } finally {
      setBusy(false);
    }
  }

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setErrorMessage("The new passwords do not match.");
      return;
    }
    setBusy(true);
    setErrorMessage("");
    setNotice("");
    try {
      const result = await changePassword({ data: { currentPassword, newPassword } });
      if (!result.success) {
        setErrorMessage("The current password did not match.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordChanged(true);
      setNotice("Your password is updated. Other admin sessions must sign in again.");
      await router.invalidate();
    } catch {
      setErrorMessage("The password could not be changed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!authenticated) {
    return (
      <AdminLogin
        busy={busy}
        errorMessage={errorMessage}
        loginPassword={loginPassword}
        passwordChanged={passwordChanged}
        onChange={setLoginPassword}
        onSubmit={handleLogin}
      />
    );
  }

  return (
    <div className="admin-site">
      <header className="admin-topbar">
        <Link className="admin-brand" to="/">
          <span className="admin-brand__mark">WA</span>
          <span>Portfolio desk</span>
        </Link>
        <div className="admin-topbar__actions">
          <Link className="admin-view-link" to="/">
            <ArrowLeft aria-hidden="true" />
            View portfolio
          </Link>
          <Button variant="ghost" size="sm" onClick={() => void handleLogout()}>
            <LogOut aria-hidden="true" />
            Sign out
          </Button>
        </div>
      </header>

      <div className="admin-layout">
        <aside className="admin-sidebar" aria-label="Admin sections">
          <p className="admin-sidebar__eyebrow">Manage</p>
          <nav className="admin-nav" aria-label="Admin sections">
            {tabs.map(({ id, label, icon: Icon }) => (
              <Button
                key={id}
                variant="ghost"
                className={`admin-nav__item${activeTab === id ? " is-active" : ""}`}
                aria-current={activeTab === id ? "page" : undefined}
                onClick={() => {
                  setActiveTab(id);
                  setNotice("");
                  setErrorMessage("");
                }}
              >
                <Icon aria-hidden="true" />
                <span>{label}</span>
                {id === "inbox" && messages.length > 0 ? (
                  <span className="admin-nav__count">{messages.length}</span>
                ) : null}
              </Button>
            ))}
          </nav>
          <div className="admin-sidebar__note">
            <ShieldCheck aria-hidden="true" />
            <p>Changes are saved to your live portfolio.</p>
          </div>
        </aside>

        <main className="admin-content">
          <div className="admin-content__heading">
            <div>
              <p className="admin-kicker">Waqas Ayub / Portfolio</p>
              <h1>{tabs.find((tab) => tab.id === activeTab)?.label}</h1>
            </div>
            <span className="admin-live-state">
              <span /> Live site
            </span>
          </div>

          {!passwordChanged ? (
            <div className="admin-notice admin-notice--warning" role="status">
              <ShieldCheck aria-hidden="true" />
              <span>A starter password is active. Change it in Settings before sharing the admin link.</span>
            </div>
          ) : null}
          {errorMessage ? <p className="admin-alert admin-alert--error" role="alert">{errorMessage}</p> : null}
          {notice ? <p className="admin-alert admin-alert--success" role="status">{notice}</p> : null}

          {loadingData ? (
            <div className="admin-loading" role="status" aria-live="polite">
              <span className="admin-loading__mark" />
              Loading your portfolio…
            </div>
          ) : null}

          {!loadingData && portfolio && activeTab === "profile" ? (
            <ProfileEditor
              profile={portfolio.profile}
              busy={busy}
              onChange={(profile) => setPortfolio((current) => current ? { ...current, profile } : current)}
              onSave={() => void handleSavePortfolio()}
              onUpload={(file) => void handleUpload(file, { kind: "profile" })}
            />
          ) : null}
          {!loadingData && portfolio && activeTab === "skills" ? (
            <SkillsEditor
              skills={portfolio.skills}
              busy={busy}
              onChange={(skills) => setPortfolio((current) => current ? { ...current, skills } : current)}
              onSave={() => void handleSavePortfolio()}
            />
          ) : null}
          {!loadingData && portfolio && activeTab === "projects" ? (
            <ProjectsEditor
              projects={portfolio.projects}
              busy={busy}
              onChange={(projects) => setPortfolio((current) => current ? { ...current, projects } : current)}
              onSave={() => void handleSavePortfolio()}
              onUpload={(id, file) => void handleUpload(file, { kind: "project", id })}
            />
          ) : null}
          {!loadingData && activeTab === "inbox" ? (
            <InboxEditor
              messages={messages}
              busy={busy}
              hasMore={hasMoreMessages}
              onLoadMore={() => void handleLoadMoreMessages()}
              onDelete={(id) => void handleDeleteMessage(id)}
            />
          ) : null}
          {!loadingData && activeTab === "settings" ? (
            <PasswordSettings
              busy={busy}
              passwordChanged={passwordChanged}
              currentPassword={currentPassword}
              newPassword={newPassword}
              confirmPassword={confirmPassword}
              onCurrentChange={setCurrentPassword}
              onNewChange={setNewPassword}
              onConfirmChange={setConfirmPassword}
              onSubmit={handleChangePassword}
            />
          ) : null}
        </main>
      </div>
    </div>
  );
}

function AdminLogin({
  busy,
  errorMessage,
  loginPassword,
  passwordChanged,
  onChange,
  onSubmit,
}: {
  busy: boolean;
  errorMessage: string;
  loginPassword: string;
  passwordChanged: boolean;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <main className="admin-login-page">
      <div className="admin-login-top">
        <Link className="admin-login-back" to="/">
          <ArrowLeft aria-hidden="true" />
          Back to portfolio
        </Link>
        <span className="admin-login-label">WA / PRIVATE</span>
      </div>
      <section className="admin-login-panel" aria-labelledby="admin-login-title">
        <div className="admin-login-symbol"><ShieldCheck aria-hidden="true" /></div>
        <p className="admin-kicker">Portfolio access</p>
        <h1 id="admin-login-title">Admin sign in</h1>
        <p className="admin-login-copy">Sign in to update your portfolio and read new messages.</p>
        {!passwordChanged ? (
          <p className="admin-login-warning">The starter password is active. Change it in Settings after signing in.</p>
        ) : null}
        <form className="admin-login-form" onSubmit={onSubmit}>
          <AdminField
            label="Password"
            type="password"
            autoComplete="current-password"
            value={loginPassword}
            onChange={onChange}
            required
          />
          {errorMessage ? <p className="admin-alert admin-alert--error" role="alert">{errorMessage}</p> : null}
          <Button className="admin-primary-button" type="submit" size="lg" disabled={busy}>
            <ShieldCheck aria-hidden="true" />
            {busy ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </section>
      <p className="admin-login-footer">Waqas Ayub · Portfolio administration</p>
    </main>
  );
}

function ProfileEditor({
  profile,
  busy,
  onChange,
  onSave,
  onUpload,
}: {
  profile: PortfolioProfile;
  busy: boolean;
  onChange: (profile: PortfolioProfile) => void;
  onSave: () => void;
  onUpload: (file: File) => void;
}) {
  function update<K extends keyof PortfolioProfile>(key: K, value: PortfolioProfile[K]) {
    onChange({ ...profile, [key]: value });
  }

  function updateSocial(key: keyof PortfolioProfile["socialLinks"], value: string) {
    onChange({ ...profile, socialLinks: { ...profile.socialLinks, [key]: value } });
  }

  return (
    <section className="admin-editor-section" aria-labelledby="profile-editor-title">
      <PanelHeading
        id="profile-editor-title"
        eyebrow="Profile & hero"
        title="Your introduction"
        description="Update the details visitors see first and in your About section."
        action={<SaveButton busy={busy} onClick={onSave} />}
      />
      <div className="admin-form-grid">
        <AdminField label="Name" value={profile.name} onChange={(value) => update("name", value)} required />
        <AdminField label="Role subtitle" value={profile.roleSubtitle} onChange={(value) => update("roleSubtitle", value)} required />
        <div className="admin-field admin-field--wide">
          <label htmlFor="admin-about-bio">About bio</label>
          <textarea
            id="admin-about-bio"
            rows={6}
            value={profile.aboutBio}
            onChange={(event) => update("aboutBio", event.currentTarget.value)}
          />
        </div>
        <AdminField label="Profile photo URL" type="url" value={profile.photoUrl} onChange={(value) => {
          onChange({ ...profile, photoUrl: value, photoPath: "", photoDisplayUrl: value });
        }} placeholder="https://…" />
        <AdminField label="Resume PDF link" type="url" value={profile.resumeUrl} onChange={(value) => update("resumeUrl", value)} placeholder="https://…" />
        <div className="admin-field admin-field--wide admin-upload-row">
          <div>
            <span className="admin-field__label">Profile photo upload</span>
            <p>JPEG, PNG, WEBP, or GIF · up to 5 MB</p>
          </div>
          <input
            id="profile-photo-upload"
            className="admin-file-input"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            aria-label="Upload profile photo"
            onChange={(event) => handleFileInput(event, onUpload)}
          />
          <Button type="button" variant="outline" onClick={() => clickFileInput("profile-photo-upload")}>
            <ImagePlus aria-hidden="true" />
            Upload photo
          </Button>
        </div>
        {profile.photoDisplayUrl ? (
          <div className="admin-image-preview admin-field--wide">
            <img src={profile.photoDisplayUrl} alt="Current profile photo preview" />
            <span>Current profile photo</span>
          </div>
        ) : null}
        <div className="admin-form-divider admin-field--wide"><span>Social links</span></div>
        <AdminField label="GitHub profile" type="url" value={profile.socialLinks.github} onChange={(value) => updateSocial("github", value)} placeholder="https://github.com/…" />
        <AdminField label="LinkedIn profile" type="url" value={profile.socialLinks.linkedin} onChange={(value) => updateSocial("linkedin", value)} placeholder="https://linkedin.com/in/…" />
        <AdminField label="Email address" type="email" value={profile.socialLinks.email} onChange={(value) => updateSocial("email", value)} required />
      </div>
    </section>
  );
}

function SkillsEditor({
  skills,
  busy,
  onChange,
  onSave,
}: {
  skills: PortfolioSkill[];
  busy: boolean;
  onChange: (skills: PortfolioSkill[]) => void;
  onSave: () => void;
}) {
  function updateSkill(id: string, updates: Partial<PortfolioSkill>) {
    onChange(skills.map((skill) => skill.id === id ? { ...skill, ...updates } : skill));
  }

  function moveSkill(index: number, direction: -1 | 1) {
    const target = index + direction;
    const currentSkill = skills[index];
    const targetSkill = skills[target];
    if (!currentSkill || !targetSkill) return;
    const next = [...skills];
    next[index] = targetSkill;
    next[target] = currentSkill;
    onChange(next);
  }

  function addSkill() {
    onChange([...skills, { id: `skill-${crypto.randomUUID()}`, name: "New skill", value: 50, icon: "Code2" }]);
  }

  return (
    <section className="admin-editor-section" aria-labelledby="skills-editor-title">
      <PanelHeading
        id="skills-editor-title"
        eyebrow="Skills manager"
        title="What you work with"
        description="Set the labels and confidence levels shown on your portfolio."
        action={<SaveButton busy={busy} onClick={onSave} />}
      />
      <div className="admin-list-toolbar">
        <span>{skills.length} skills</span>
        <Button type="button" variant="outline" onClick={addSkill}>
          <Plus aria-hidden="true" />
          Add skill
        </Button>
      </div>
      <div className="admin-skill-list">
        {skills.map((skill, index) => (
          <article className="admin-skill-row" key={skill.id}>
            <div className="admin-order-controls" aria-label={`Order for ${skill.name}`}>
              <Button type="button" variant="ghost" size="icon" aria-label={`Move ${skill.name} up`} disabled={index === 0} onClick={() => moveSkill(index, -1)}>
                <ArrowUp aria-hidden="true" />
              </Button>
              <Button type="button" variant="ghost" size="icon" aria-label={`Move ${skill.name} down`} disabled={index === skills.length - 1} onClick={() => moveSkill(index, 1)}>
                <ArrowDown aria-hidden="true" />
              </Button>
            </div>
            <AdminField label="Skill name" value={skill.name} onChange={(value) => updateSkill(skill.id, { name: value })} required />
            <AdminField label="Percent" type="number" min={0} max={100} value={String(skill.value)} onChange={(value) => {
              const nextValue = Number.parseInt(value, 10);
              updateSkill(skill.id, { value: Number.isNaN(nextValue) ? 0 : Math.min(100, Math.max(0, nextValue)) });
            }} required />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="admin-danger-button"
              aria-label={`Delete ${skill.name}`}
              onClick={() => onChange(skills.filter((item) => item.id !== skill.id))}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </article>
        ))}
        {skills.length === 0 ? <p className="admin-empty-state">No skills yet. Add one to get started.</p> : null}
      </div>
    </section>
  );
}

function ProjectsEditor({
  projects,
  busy,
  onChange,
  onSave,
  onUpload,
}: {
  projects: PortfolioProject[];
  busy: boolean;
  onChange: (projects: PortfolioProject[]) => void;
  onSave: () => void;
  onUpload: (id: string, file: File) => void;
}) {
  function updateProject(id: string, updates: Partial<PortfolioProject>) {
    onChange(projects.map((project) => project.id === id ? { ...project, ...updates } : project));
  }

  function moveProject(index: number, direction: -1 | 1) {
    const target = index + direction;
    const currentProject = projects[index];
    const targetProject = projects[target];
    if (!currentProject || !targetProject) return;
    const next = [...projects];
    next[index] = targetProject;
    next[target] = currentProject;
    onChange(next);
  }

  function addProject() {
    const id = `project-${crypto.randomUUID()}`;
    onChange([
      ...projects,
      {
        id,
        name: "New project",
        stack: "",
        description: "Describe what this project does.",
        kind: "custom",
        icon: "Code2",
        liveUrl: "",
        githubUrl: "",
        imageUrl: "",
        imagePath: "",
        displayImageUrl: "",
      },
    ]);
  }

  return (
    <section className="admin-editor-section" aria-labelledby="projects-editor-title">
      <PanelHeading
        id="projects-editor-title"
        eyebrow="Work / projects manager"
        title="Selected work"
        description="Edit project details, links, images, and the order visitors see them."
        action={<SaveButton busy={busy} onClick={onSave} />}
      />
      <div className="admin-list-toolbar">
        <span>{projects.length} projects</span>
        <Button type="button" variant="outline" onClick={addProject}>
          <Plus aria-hidden="true" />
          Add project
        </Button>
      </div>
      <div className="admin-project-list">
        {projects.map((project, index) => {
          const inputId = `project-image-${project.id}`;
          return (
            <article className="admin-project-item" key={project.id}>
              <div className="admin-project-item__header">
                <div className="admin-project-item__order">
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <strong>{project.name || "Untitled project"}</strong>
                </div>
                <div className="admin-order-controls">
                  <Button type="button" variant="ghost" size="icon" aria-label={`Move ${project.name} up`} disabled={index === 0} onClick={() => moveProject(index, -1)}>
                    <ArrowUp aria-hidden="true" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" aria-label={`Move ${project.name} down`} disabled={index === projects.length - 1} onClick={() => moveProject(index, 1)}>
                    <ArrowDown aria-hidden="true" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" className="admin-danger-button" aria-label={`Delete ${project.name}`} onClick={() => onChange(projects.filter((item) => item.id !== project.id))}>
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              </div>
              <div className="admin-form-grid">
                <AdminField label="Title" value={project.name} onChange={(value) => updateProject(project.id, { name: value })} required />
                <AdminField label="Tech stack" value={project.stack} onChange={(value) => updateProject(project.id, { stack: value })} placeholder="Python · Django · PostgreSQL" />
                <div className="admin-field admin-field--wide">
                  <label htmlFor={`${project.id}-description`}>Description</label>
                  <textarea id={`${project.id}-description`} rows={3} value={project.description} onChange={(event) => updateProject(project.id, { description: event.currentTarget.value })} />
                </div>
                <AdminField label="Live URL" type="url" value={project.liveUrl} onChange={(value) => updateProject(project.id, { liveUrl: value })} placeholder="https://…" />
                <AdminField label="GitHub URL" type="url" value={project.githubUrl} onChange={(value) => updateProject(project.id, { githubUrl: value })} placeholder="https://github.com/…" />
                <AdminField label="Image URL" type="url" value={project.imageUrl} onChange={(value) => updateProject(project.id, { imageUrl: value, imagePath: "", displayImageUrl: value })} placeholder="https://…" />
                <div className="admin-field admin-field--wide admin-upload-row">
                  <div>
                    <span className="admin-field__label">Project image</span>
                    <p>JPEG, PNG, WEBP, or GIF · up to 5 MB</p>
                  </div>
                  <input
                    id={inputId}
                    className="admin-file-input"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    aria-label={`Upload image for ${project.name}`}
                    onChange={(event) => handleFileInput(event, (file) => onUpload(project.id, file))}
                  />
                  <Button type="button" variant="outline" onClick={() => clickFileInput(inputId)}>
                    <ImagePlus aria-hidden="true" />
                    Upload image
                  </Button>
                </div>
                {project.displayImageUrl ? (
                  <div className="admin-image-preview admin-field--wide">
                    <img src={project.displayImageUrl} alt={`${project.name} preview`} />
                    <span>Current project image</span>
                  </div>
                ) : null}
              </div>
            </article>
          );
        })}
        {projects.length === 0 ? <p className="admin-empty-state">No projects yet. Add one to get started.</p> : null}
      </div>
    </section>
  );
}

function InboxEditor({
  messages,
  busy,
  hasMore,
  onLoadMore,
  onDelete,
}: {
  messages: ContactMessage[];
  busy: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  onDelete: (id: string) => void;
}) {
  return (
    <section className="admin-editor-section" aria-labelledby="inbox-editor-title">
      <PanelHeading
        id="inbox-editor-title"
        eyebrow="Contact messages"
        title="Your inbox"
        description="Messages visitors sent from the contact form, newest first."
      />
      <div className="admin-list-toolbar">
        <span>{messages.length} messages loaded</span>
      </div>
      {messages.length > 0 ? (
        <div className="admin-message-list">
          {messages.map((message) => (
            <article className="admin-message-item" key={message.id}>
              <div className="admin-message-item__top">
                <div>
                  <h3>{message.name}</h3>
                  <a href={`mailto:${message.email}?subject=${encodeURIComponent("Portfolio enquiry")}`}>
                    <Mail aria-hidden="true" />
                    {message.email}
                  </a>
                </div>
                <time dateTime={message.created_at}>{new Date(message.created_at).toLocaleString()}</time>
              </div>
              <p className="admin-message-item__body">{message.message}</p>
              <div className="admin-message-item__actions">
                <a className="admin-text-action" href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: Portfolio enquiry from ${message.name}`)}`}>
                  Reply by email <ArrowLeft aria-hidden="true" />
                </a>
                <Button type="button" variant="ghost" size="sm" className="admin-danger-button" disabled={busy} onClick={() => onDelete(message.id)}>
                  <Trash2 aria-hidden="true" />
                  Delete
                </Button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="admin-empty-state admin-empty-state--inbox">
          <Inbox aria-hidden="true" />
          <h3>No messages yet</h3>
          <p>New contact form submissions will appear here.</p>
        </div>
      )}
      {hasMore ? (
        <div className="admin-load-more">
          <Button type="button" variant="outline" disabled={busy} onClick={onLoadMore}>Load older messages</Button>
        </div>
      ) : null}
    </section>
  );
}

function PasswordSettings({
  busy,
  passwordChanged,
  currentPassword,
  newPassword,
  confirmPassword,
  onCurrentChange,
  onNewChange,
  onConfirmChange,
  onSubmit,
}: {
  busy: boolean;
  passwordChanged: boolean;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  onCurrentChange: (value: string) => void;
  onNewChange: (value: string) => void;
  onConfirmChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <section className="admin-editor-section" aria-labelledby="password-settings-title">
      <PanelHeading
        id="password-settings-title"
        eyebrow="Security"
        title="Admin password"
        description="Change the shared password used to access this panel."
      />
      <div className={`admin-password-status${passwordChanged ? " is-custom" : ""}`}>
        <ShieldCheck aria-hidden="true" />
        <div>
          <strong>{passwordChanged ? "Custom password active" : "Starter password active"}</strong>
          <p>{passwordChanged ? "Only the current password can be used to sign in." : "Replace the starter password with one only you know."}</p>
        </div>
      </div>
      <form className="admin-password-form" onSubmit={onSubmit}>
        <AdminField label="Current password" type="password" autoComplete="current-password" value={currentPassword} onChange={onCurrentChange} required />
        <AdminField label="New password" type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={onNewChange} required />
        <AdminField label="Confirm new password" type="password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={onConfirmChange} required />
        <p className="admin-password-hint">Use at least 8 characters. Changing it signs out other active admin sessions.</p>
        <div className="admin-form-actions">
          <Button className="admin-primary-button" type="submit" disabled={busy}>
            <Save aria-hidden="true" />
            Update password
          </Button>
        </div>
      </form>
    </section>
  );
}

function PanelHeading({
  id,
  eyebrow,
  title,
  description,
  action,
}: {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="admin-panel-heading">
      <div>
        <p className="admin-kicker">{eyebrow}</p>
        <h2 id={id}>{title}</h2>
        <p>{description}</p>
      </div>
      {action ? <div className="admin-panel-heading__action">{action}</div> : null}
    </div>
  );
}

function AdminField({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  autoComplete,
  required = false,
  min,
  max,
  minLength,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  min?: number;
  max?: number;
  minLength?: number;
}) {
  return (
    <div className="admin-field">
      <label>{label}</label>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        min={min}
        max={max}
        minLength={minLength}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
    </div>
  );
}

function SaveButton({ busy, onClick }: { busy: boolean; onClick: () => void }) {
  return (
    <Button className="admin-primary-button" type="button" disabled={busy} onClick={onClick}>
      <Save aria-hidden="true" />
      {busy ? "Saving…" : "Save changes"}
    </Button>
  );
}

function handleFileInput(event: ChangeEvent<HTMLInputElement>, callback: (file: File) => void) {
  const file = event.currentTarget.files?.[0];
  event.currentTarget.value = "";
  if (file) callback(file);
}

function clickFileInput(id: string) {
  const input = document.getElementById(id);
  if (input instanceof HTMLInputElement) input.click();
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 32_768;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length)));
  }
  return btoa(binary);
}