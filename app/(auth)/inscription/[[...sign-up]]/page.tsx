import type { Metadata } from "next";
import { SignUp } from "@clerk/nextjs";
import { clerkAppearance } from "@/lib/auth/clerk-appearance";

export const metadata: Metadata = { title: "Inscription" };

export default function Page() {
  return <SignUp appearance={clerkAppearance} />;
}
