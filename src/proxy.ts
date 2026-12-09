import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/auth/token";

/**
 * Primeira barreira do painel: redireciona visitantes sem sessão para o login.
 * Cada Server Action e rota de upload também verifica a sessão por conta própria.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const authed = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);
  const isLogin = pathname === "/admin/login";

  if (!authed && !isLogin) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  if (authed && isLogin) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
