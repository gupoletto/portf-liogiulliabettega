#!/usr/bin/env node
/**
 * Define o login da administradora direto na Vercel (produção e preview):
 * ADMIN_EMAIL e ADMIN_PASSWORD_HASH, como variáveis "Sensitive".
 * A senha é digitada sem aparecer na tela, vira hash aqui mesmo e nunca é salva.
 *
 *   npm run setup-admin
 *
 * Requer o projeto ligado à Vercel (`npx vercel link`) e login na CLI.
 */
import { randomBytes, scrypt } from "node:crypto";
import { spawnSync } from "node:child_process";
import { createInterface } from "node:readline";

const ENVIRONMENTS = ["production", "preview"];

function ask(question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    let muted = false;
    rl._writeToOutput = (s) => {
      if (!muted) rl.output.write(s);
    };
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer.trim());
    });
    muted = hidden;
  });
}

function hashPassword(password) {
  const N = 2 ** 15;
  const r = 8;
  const p = 1;
  const salt = randomBytes(16);
  return new Promise((resolve, reject) =>
    scrypt(password, salt, 64, { N, r, p, maxmem: 256 * 1024 * 1024 }, (error, key) =>
      error ? reject(error) : resolve(["scrypt", N, r, p, salt.toString("base64url"), key.toString("base64url")].join(":")),
    ),
  );
}

function setEnv(name, value, environment) {
  // o valor vai pela entrada padrão, nunca como argumento visível na lista de processos
  const result = spawnSync("npx", ["--yes", "vercel@68", "env", "add", name, environment, "--sensitive", "--force", "--yes"], {
    input: value,
    stdio: ["pipe", "ignore", "inherit"],
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    console.error(`\nNão consegui salvar ${name} (${environment}). Rode \`npx vercel login\` e \`npx vercel link\` e tente de novo.`);
    process.exit(1);
  }
}

const email = await ask("E-mail da administradora: ");
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("E-mail inválido.");
  process.exit(1);
}
const password = await ask("Senha (mínimo 12 caracteres, não aparece na tela): ", { hidden: true });
if (password.length < 12) {
  console.error("Senha muito curta. Use pelo menos 12 caracteres.");
  process.exit(1);
}
if ((await ask("Repita a senha: ", { hidden: true })) !== password) {
  console.error("As senhas não conferem.");
  process.exit(1);
}

const hash = await hashPassword(password);
for (const environment of ENVIRONMENTS) {
  process.stdout.write(`Salvando na Vercel (${environment})… `);
  setEnv("ADMIN_EMAIL", email, environment);
  setEnv("ADMIN_PASSWORD_HASH", hash, environment);
  console.log("ok");
}
console.log("\nPronto! Faça um novo deploy para o login passar a valer (o Claude pode fazer isso por você).");
