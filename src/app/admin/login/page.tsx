import { LoginForm } from "./login-form";

export const metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <main className="grid min-h-svh md:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-ink p-10 text-paper md:flex">
        <p className="label text-paper/50">Painel da administradora</p>
        <p className="font-serif text-7xl leading-[0.9]">
          Cada frame
          <br />
          <em>no seu lugar.</em>
        </p>
        <span className="h-2 w-2 rounded-full bg-safelight" />
      </div>
      <div className="flex items-center justify-center px-6 py-16">
        <LoginForm />
      </div>
    </main>
  );
}
