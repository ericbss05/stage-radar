import type { Metadata } from "next";
import { SignIn } from "@clerk/nextjs";
import { clerkAppearance } from "@/lib/auth/clerk-appearance";

export const metadata: Metadata = { title: "Connexion" };

export default function Page() {
  return <SignIn appearance={clerkAppearance} />;
}
