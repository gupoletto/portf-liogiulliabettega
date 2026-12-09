"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, type LoginState } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});

  return (
    <form action={action} className="w-full max-w-sm space-y-6">
      <div>
        <h1 className="font-serif text-5xl leading-none">Entrar</h1>
        <p className="mt-3 text-sm text-ink/55">Acesso restrito para editar o portfólio.</p>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-[0.8rem] font-medium text-ink/80">E-mail</span>
        <input
          name="email"
          type="email"
          defaultValue={state.email}
          autoComplete="username"
          required
          className="w-full rounded-xl border border-ink/15 bg-white px-3.5 py-3 outline-none transition focus:border-ink focus:ring-4 focus:ring-ink/5"
        />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-[0.8rem] font-medium text-ink/80">Senha</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="w-full rounded-xl border border-ink/15 bg-white px-3.5 py-3 outline-none transition focus:border-ink focus:ring-4 focus:ring-ink/5"
        />
      </label>

      {state.error && (
        <p role="alert" className="rounded-xl bg-safelight/10 px-3.5 py-2.5 text-sm text-safelight">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full bg-ink py-3.5 text-sm font-medium text-paper transition hover:bg-ink/85 disabled:opacity-50"
      >
        {pending ? "Entrando…" : "Entrar"}
      </button>

      <Link href="/" className="block text-center text-sm text-ink/50 underline-offset-4 hover:underline">
        ← Voltar para o site
      </Link>
    </form>
  );
}
