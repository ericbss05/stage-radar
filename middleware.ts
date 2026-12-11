import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

// Next.js 15 : le fichier s'appelle middleware.ts (proxy.ts n'existe qu'à partir de Next.js 16).

/** Zones privées : groupes (app) et (onboarding). */
const isProtectedRoute = createRouteMatcher([
  "/radar(.*)",
  "/profil(.*)",
  "/onboarding(.*)",
  "/chargement(.*)",
]);

/** Pages d'authentification : inutiles pour quelqu'un de déjà connecté. */
const isAuthPage = createRouteMatcher(["/connexion(.*)", "/inscription(.*)"]);

// Tout le reste est public : (marketing), (legal), (auth), /api/webhooks/*, /api/cron/*
// (ces deux dernières routes se protègent elles-mêmes par signature ou secret).
export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    // Sans session : redirection vers NEXT_PUBLIC_CLERK_SIGN_IN_URL (/connexion), puis retour sur la page demandée.
    // (auth.protect() renverrait un 404 aux requêtes qui ne viennent pas d'une navigation de navigateur.)
    const { userId, redirectToSignIn } = await auth();
    if (!userId) return redirectToSignIn({ returnBackUrl: req.url });
    return;
  }

  if (isAuthPage(req) && !req.nextUrl.pathname.includes("sso-callback")) {
    const { userId } = await auth();
    if (userId) return NextResponse.redirect(new URL("/radar", req.url));
  }
});

export const config = {
  matcher: [
    // Ignore les fichiers internes de Next.js et les fichiers statiques.
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest|mp4|webm|txt|xml)).*)",
    "/(api|trpc)(.*)",
  ],
};
