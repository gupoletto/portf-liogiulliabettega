import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyPassword } from "./password";
import { HINT_COOKIE, SESSION_COOKIE, SESSION_MAX_AGE, signSession, verifySession } from "./token";

const production = process.env.NODE_ENV === "production";

/**
 * Em produção a senha só é aceita como hash (ADMIN_PASSWORD_HASH).
 * ADMIN_PASSWORD em texto puro serve apenas para desenvolvimento local.
 */
export function isAuthConfigured() {
  const secret = process.env.SESSION_SECRET;
  const hasPassword = Boolean(process.env.ADMIN_PASSWORD_HASH || (!production && process.env.ADMIN_PASSWORD));
  return Boolean(process.env.ADMIN_EMAIL && secret && secret.length >= 32 && hasPassword);
}

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

/** Confere e-mail e senha sem revelar, pelo tempo de resposta, qual dos dois errou. */
export async function checkCredentials(email: string, password: string) {
  if (!isAuthConfigured()) return false;
  const emailOk = timingSafeEqual(
    digest(email.trim().toLowerCase()),
    digest(process.env.ADMIN_EMAIL!.trim().toLowerCase()),
  );
  const hash = process.env.ADMIN_PASSWORD_HASH;
  const passwordOk = hash
    ? await verifyPassword(password, hash)
    : timingSafeEqual(digest(password), digest(process.env.ADMIN_PASSWORD!));
  return emailOk && passwordOk;
}

const cookieOptions = { secure: production, sameSite: "lax" as const, path: "/" };

export async function createSession() {
  const token = await signSession();
  const store = await cookies();
  store.set(SESSION_COOKIE, token, { ...cookieOptions, httpOnly: true, maxAge: SESSION_MAX_AGE });
  store.set(HINT_COOKIE, "1", { ...cookieOptions, maxAge: SESSION_MAX_AGE });
}

export async function destroySession() {
  const store = await cookies();
  // mesmos atributos da criação, senão o navegador ignora a remoção de cookies `__Host-`
  store.set(SESSION_COOKIE, "", { ...cookieOptions, httpOnly: true, maxAge: 0 });
  store.set(HINT_COOKIE, "", { ...cookieOptions, maxAge: 0 });
}

export async function isAdmin() {
  const store = await cookies();
  return verifySession(store.get(SESSION_COOKIE)?.value);
}

/** Use no início de toda Server Action e página protegida. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
