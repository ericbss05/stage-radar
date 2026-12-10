import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "@/components/shared/Brand";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh place-items-center px-5 py-10">
      <div className="grid w-full max-w-[420px] gap-8">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-[-0.02em]">
          <Brand />
        </Link>
        <main id="main">{children}</main>
      </div>
    </div>
  );
}
