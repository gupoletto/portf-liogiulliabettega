import { jwtVerify, SignJWT } from "jose";

/** Funções puras de sessão, usadas tanto pelo proxy quanto pelo servidor. */

/** Em produção o prefixo `__Host-` impede que o cookie seja aceito sem HTTPS ou em subdomínios. */
export const SESSION_COOKIE = process.env.NODE_ENV === "production" ? "__Host-gb_session" : "gb_session";
/** Cookie não sensível, legível no navegador, só para exibir o atalho "Editar site". */
export const HINT_COOKIE = "gb_admin";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

function secretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) return null;
  return new TextEncoder().encode(secret);
}

export async function signSession() {
  const key = secretKey();
  if (!key) throw new Error("SESSION_SECRET ausente ou com menos de 32 caracteres");
  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("admin")
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(key);
}

export async function verifySession(token: string | undefined): Promise<boolean> {
  const key = secretKey();
  if (!token || !key) return false;
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    return payload.sub === "admin" && payload.role === "admin";
  } catch {
    return false;
  }
}
