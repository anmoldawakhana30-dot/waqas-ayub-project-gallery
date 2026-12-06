import { createServerFn } from "@tanstack/react-start";
import { useSession } from "@tanstack/react-start/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { hasCurrentAdminSession, type AdminSessionState } from "@/lib/admin-access";
import type {
  ContactMessage,
  PortfolioContent,
  PortfolioProject,
  PortfolioProfile,
  PortfolioSkill,
} from "@/lib/portfolio-data";
import type { Database, Json } from "@/integrations/supabase/types";

const MEDIA_BUCKET = "portfolio-media";
const SIGNED_URL_SECONDS = 60 * 60 * 24 * 5;
const mediaTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;

const secureUrl = z
  .string()
  .trim()
  .max(2048)
  .refine((value) => value === "" || value.startsWith("https://"), "Use a secure web address.");
const mediaPath = z
  .string()
  .max(512)
  .refine((value) => value === "" || value.startsWith("portfolio/"), "Invalid image path.");

const profileSchema = z.object({
  name: z.string().trim().min(1).max(100),
  roleSubtitle: z.string().trim().min(1).max(140),
  aboutBio: z.string().trim().min(1).max(4000),
  photoUrl: secureUrl,
  photoPath: mediaPath,
  resumeUrl: secureUrl,
  socialLinks: z.object({
    github: secureUrl,
    linkedin: secureUrl,
    email: z.string().trim().email().max(320),
  }),
});

const skillSchema = z.object({
  id: z.string().trim().min(1).max(120),
  name: z.string().trim().min(1).max(120),
  value: z.number().int().min(0).max(100),
  icon: z.string().trim().min(1).max(60),
});

const projectSchema = z.object({
  id: z.string().trim().min(1).max(120),
  name: z.string().trim().min(1).max(120),
  stack: z.string().trim().max(400),
  description: z.string().trim().min(1).max(2000),
  kind: z.string().trim().max(80),
  icon: z.string().trim().min(1).max(60),
  liveUrl: secureUrl,
  githubUrl: secureUrl,
  imageUrl: secureUrl,
  imagePath: mediaPath,
});

const portfolioSchema = z.object({
  profile: profileSchema,
  skills: z.array(skillSchema),
  projects: z.array(projectSchema),
});

type AdminSettings = Database["public"]["Tables"]["admin_settings"]["Row"];
type StoredPortfolio = Pick<PortfolioContent, "profile" | "skills" | "projects">;

function sessionConfig() {
  const password = process.env["SESSION_SECRET"];
  if (!password) throw new Error("Admin sessions are unavailable.");
  return {
    password,
    name: "waqas-admin-session",
    maxAge: 60 * 60 * 24 * 7,
    cookie: {
      httpOnly: true,
      secure: true,
      sameSite: "lax" as const,
      path: "/",
    },
  };
}

function createPublicClient(url: string, key: string): SupabaseClient<Database> {
  return createClient<Database>(url, key, {
    auth: {
      storage: undefined,
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(
          typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
        );
        if (init?.headers) new Headers(init.headers).forEach((value, name) => headers.set(name, value));
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

function hashHex(value: string): Promise<ArrayBuffer> {
  return crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
}

async function passwordHash(password: string, salt: string): Promise<string> {
  const digest = new Uint8Array(await hashHex(`${salt}\u0000${password}`));
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function constantTimeHashEquals(left: string, right: string): boolean {
  if (left.length !== 64 || right.length !== 64) return false;
  let difference = 0;
  for (let index = 0; index < 64; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

async function checkPassword(
  password: string,
  settings: AdminSettings,
  initialPassword: string | undefined,
): Promise<boolean> {
  if (settings.password_hash && settings.password_salt) {
    return constantTimeHashEquals(
      await passwordHash(password, settings.password_salt),
      settings.password_hash,
    );
  }
  if (!initialPassword) return false;
  return constantTimeHashEquals(await passwordHash(password, "initial-admin-password"), await passwordHash(initialPassword, "initial-admin-password"));
}

async function readAdminSettings(client: SupabaseClient<Database>): Promise<AdminSettings> {
  const { data, error } = await client
    .from("admin_settings")
    .select("singleton, password_salt, password_hash, password_version, updated_at")
    .eq("singleton", true)
    .maybeSingle();
  if (error || !data) throw new Error("Admin settings are unavailable.");
  return data;
}

async function requireAdminAccess() {
  const session = await useSession<AdminSessionState>(sessionConfig());
  if (!session.data.unlocked) throw new Error("Admin session expired. Sign in again.");

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const settings = await readAdminSettings(supabaseAdmin);
  if (!hasCurrentAdminSession(session.data, settings.password_version)) {
    await session.clear();
    throw new Error("Admin session expired. Sign in again.");
  }
  return { session, client: supabaseAdmin, settings };
}

function asStoredPortfolio(profile: Json, skills: Json, projects: Json): StoredPortfolio {
  return {
    profile: profile as unknown as PortfolioProfile,
    skills: skills as unknown as PortfolioSkill[],
    projects: projects as unknown as PortfolioProject[],
  };
}

async function imageUrl(client: SupabaseClient<Database>, path: string): Promise<string> {
  if (!path) return "";
  const { data, error } = await client.storage
    .from(MEDIA_BUCKET)
    .createSignedUrl(path, SIGNED_URL_SECONDS);
  return error ? "" : data.signedUrl;
}

async function addDisplayUrls(
  client: SupabaseClient<Database>,
  content: StoredPortfolio,
): Promise<PortfolioContent> {
  const [profilePhotoUrl, projects] = await Promise.all([
    imageUrl(client, content.profile.photoPath),
    Promise.all(
      content.projects.map(async (project) => ({
        ...project,
        displayImageUrl: project.imageUrl || (await imageUrl(client, project.imagePath)),
      })),
    ),
  ]);
  return {
    profile: {
      ...content.profile,
      photoDisplayUrl: content.profile.photoUrl || profilePhotoUrl,
    },
    skills: content.skills,
    projects,
  };
}

async function readStoredPortfolio(client: SupabaseClient<Database>): Promise<StoredPortfolio> {
  const { data, error } = await client
    .from("portfolio_content")
    .select("profile, skills, projects")
    .eq("singleton", true)
    .maybeSingle();
  if (error || !data) throw new Error("Portfolio content is unavailable.");
  return asStoredPortfolio(data.profile, data.skills, data.projects);
}

export const getPortfolioContent = createServerFn({ method: "GET" }).handler(async () => {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Portfolio content is unavailable.");
  const publicClient = createPublicClient(url, key);
  const content = await readStoredPortfolio(publicClient);
  const hasUploadedMedia = Boolean(
    content.profile.photoPath || content.projects.some((project) => project.imagePath),
  );
  if (!hasUploadedMedia) {
    return {
      ...content,
      profile: { ...content.profile, photoDisplayUrl: content.profile.photoUrl },
      projects: content.projects.map((project) => ({
        ...project,
        displayImageUrl: project.imageUrl,
      })),
    };
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return addDisplayUrls(supabaseAdmin, content);
});

export const getAdminStatus = createServerFn({ method: "GET" }).handler(async () => {
  const session = await useSession<AdminSessionState>(sessionConfig());
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const settings = await readAdminSettings(supabaseAdmin);
  const unlocked = hasCurrentAdminSession(session.data, settings.password_version);
  if (session.data.unlocked && !unlocked) await session.clear();
  return { unlocked, passwordChanged: Boolean(settings.password_hash) };
});

export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ password: z.string().min(1).max(512) }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const settings = await readAdminSettings(supabaseAdmin);
    const initialPassword = process.env["SITE_PASSWORD"];
    if (!(await checkPassword(data.password, settings, initialPassword))) {
      return { success: false as const };
    }
    const session = await useSession<AdminSessionState>(sessionConfig());
    await session.update({ unlocked: true, passwordVersion: settings.password_version });
    return { success: true as const };
  });

export const adminLogout = createServerFn({ method: "POST" }).handler(async () => {
  const session = await useSession<AdminSessionState>(sessionConfig());
  await session.clear();
  return { success: true as const };
});

export const getAdminPortfolio = createServerFn({ method: "GET" }).handler(async () => {
  const { client } = await requireAdminAccess();
  return addDisplayUrls(client, await readStoredPortfolio(client));
});

export const saveAdminPortfolio = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => portfolioSchema.parse(input))
  .handler(async ({ data }) => {
    const { client } = await requireAdminAccess();
    const { error } = await client
      .from("portfolio_content")
      .update({
        profile: JSON.parse(JSON.stringify(data.profile)) as Json,
        skills: JSON.parse(JSON.stringify(data.skills)) as Json,
        projects: JSON.parse(JSON.stringify(data.projects)) as Json,
        updated_at: new Date().toISOString(),
      })
      .eq("singleton", true);
    if (error) throw new Error("Portfolio changes could not be saved.");
    return { success: true as const };
  });

export const getAdminMessages = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ offset: z.number().int().min(0).max(100_000) }).parse(input))
  .handler(async ({ data }) => {
    const { client } = await requireAdminAccess();
    const { data: messages, error } = await client
      .from("contact_messages")
      .select("id, name, email, message, created_at")
      .order("created_at", { ascending: false })
      .range(data.offset, data.offset + 49);
    if (error) throw new Error("Messages could not be loaded.");
    return {
      messages: (messages ?? []) as ContactMessage[],
      hasMore: (messages?.length ?? 0) === 50,
    };
  });

export const deleteAdminMessage = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const { client } = await requireAdminAccess();
    const { error } = await client.from("contact_messages").delete().eq("id", data.id);
    if (error) throw new Error("Message could not be deleted.");
    return { success: true as const };
  });

export const uploadAdminImage = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z
      .object({
        contentType: z.enum(mediaTypes),
        base64: z.string().min(1).max(6_700_000),
        byteLength: z.number().int().min(1).max(5_000_000),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { client } = await requireAdminAccess();
    let decoded: string;
    try {
      decoded = atob(data.base64);
    } catch {
      throw new Error("That image could not be read.");
    }
    if (decoded.length !== data.byteLength || decoded.length > 5_000_000) {
      throw new Error("Choose an image smaller than 5 MB.");
    }
    const bytes = new Uint8Array(decoded.length);
    for (let index = 0; index < decoded.length; index += 1) {
      bytes[index] = decoded.charCodeAt(index);
    }
    const buffer = new ArrayBuffer(bytes.length);
    new Uint8Array(buffer).set(bytes);
    const extensionByType: Record<(typeof mediaTypes)[number], string> = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
      "image/gif": "gif",
    };
    const path = `portfolio/${crypto.randomUUID()}.${extensionByType[data.contentType]}`;
    const { error } = await client.storage.from(MEDIA_BUCKET).upload(
      path,
      new Blob([buffer], { type: data.contentType }),
      { contentType: data.contentType, cacheControl: "3600", upsert: false },
    );
    if (error) throw new Error("The image could not be uploaded.");
    const previewUrl = await imageUrl(client, path);
    if (!previewUrl) throw new Error("The image preview could not be created.");
    return { path, previewUrl };
  });

export const changeAdminPassword = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z
      .object({
        currentPassword: z.string().min(1).max(512),
        newPassword: z.string().min(8).max(128),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { client, session, settings } = await requireAdminAccess();
    const initialPassword = process.env["SITE_PASSWORD"];
    if (!(await checkPassword(data.currentPassword, settings, initialPassword))) {
      return { success: false as const, reason: "current-password" as const };
    }
    const salt = crypto.randomUUID();
    const newHash = await passwordHash(data.newPassword, salt);
    const nextVersion = settings.password_version + 1;
    const { error } = await client
      .from("admin_settings")
      .update({
        password_salt: salt,
        password_hash: newHash,
        password_version: nextVersion,
        updated_at: new Date().toISOString(),
      })
      .eq("singleton", true);
    if (error) throw new Error("The password could not be changed.");
    await session.update({ unlocked: true, passwordVersion: nextVersion });
    return { success: true as const };
  });