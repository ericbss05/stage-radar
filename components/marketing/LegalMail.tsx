import { LegalValue } from "@/components/marketing/LegalValue";

export function LegalMail({ email }: { email: string }) {
  return (
    <a href={email.startsWith("[") ? undefined : `mailto:${email}`}>
      <LegalValue>{email}</LegalValue>
    </a>
  );
}
