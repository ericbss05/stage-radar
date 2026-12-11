import { loadUserData, recordAuditEvent } from "@/db/queries/export";
import { getCurrentUser } from "@/lib/auth/current-user";
import type { User } from "@/db/schema";

/** Clés qui ne doivent jamais sortir vers l'interface, même par erreur (données de décideur, clés internes). */
const FORBIDDEN_KEYS = new Set(["emailEnc", "firstNameEnc", "email_enc", "first_name_enc", "storageKey", "storage_key", "emailHash", "email_hash"]);

/** Retire récursivement les clés interdites (filet de sécurité en plus de la sélection colonne par colonne). */
export function stripForbidden<T>(value: T): T {
  if (Array.isArray(value)) return value.map(stripForbidden) as T;
  if (value && typeof value === "object" && !(value instanceof Date)) {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([k, v]) => !FORBIDDEN_KEYS.has(k) && v !== undefined)
        .map(([k, v]) => [k, stripForbidden(v)]),
    ) as T;
  }
  return value;
}

export type ExportDeps = {
  getUser: () => Promise<User | null>;
  loadData: (userId: string) => Promise<Record<string, unknown>>;
  audit: (userId: string) => Promise<void>;
};

/** Export RGPD (droit d'accès / portabilité) : un objet JSON de toutes les données de l'utilisateur connecté. */
export async function exportMyDataWith(deps: ExportDeps) {
  const user = await deps.getUser();
  if (!user) throw new Error("Non connecté.");
  await deps.audit(user.id);
  const data = await deps.loadData(user.id);
  return stripForbidden({ exportedAt: new Date().toISOString(), ...data });
}

export const exportMyDataDefault = () =>
  exportMyDataWith({
    getUser: getCurrentUser,
    loadData: (id) => loadUserData(id),
    audit: (id) => recordAuditEvent(id, "data_export_requested"),
  });
