import "server-only";
import { scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

/**
 * Verifica a senha contra um hash scrypt no formato
 * `scrypt:N:r:p:salt:hash` (salt e hash em base64url), gerado por
 * `npm run hash-password`. A senha em si nunca fica guardada.
 */
export async function verifyPassword(password: string, stored: string) {
  const parts = stored.trim().split(":");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, n, r, p, saltB64, hashB64] = parts;
  const expected = Buffer.from(hashB64, "base64url");
  const options = { N: Number(n), r: Number(r), p: Number(p), maxmem: 256 * 1024 * 1024 };
  if (!expected.length || ![options.N, options.r, options.p].every(Number.isInteger)) return false;
  try {
    const actual = await scryptAsync(password, Buffer.from(saltB64, "base64url"), expected.length, options);
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

function scryptAsync(password: string, salt: Buffer, length: number, options: ScryptOptions) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, length, options, (error, key) => (error ? reject(error) : resolve(key))),
  );
}
