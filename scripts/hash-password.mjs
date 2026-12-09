#!/usr/bin/env node
/**
 * Gera o hash da senha da administradora (ADMIN_PASSWORD_HASH).
 * A senha é digitada sem aparecer na tela e nunca é salva em lugar nenhum.
 *
 *   npm run hash-password
 */
import { randomBytes, scrypt } from "node:crypto";
import { createInterface } from "node:readline";

const N = 2 ** 15;
const r = 8;
const p = 1;

function ask(question) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    let muted = false;
    rl._writeToOutput = (s) => {
      if (!muted) rl.output.write(s);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
    muted = true;
  });
}

const password = await ask("Nova senha (mínimo 12 caracteres): ");
if (password.length < 12) {
  console.error("Senha muito curta. Use pelo menos 12 caracteres.");
  process.exit(1);
}
const confirm = await ask("Repita a senha: ");
if (confirm !== password) {
  console.error("As senhas não conferem.");
  process.exit(1);
}

const salt = randomBytes(16);
scrypt(password, salt, 64, { N, r, p, maxmem: 256 * 1024 * 1024 }, (error, key) => {
  if (error) throw error;
  const hash = ["scrypt", N, r, p, salt.toString("base64url"), key.toString("base64url")].join(":");
  console.log("\nCole este valor na variável ADMIN_PASSWORD_HASH (Vercel → Settings → Environment Variables):\n");
  console.log(hash + "\n");
});
