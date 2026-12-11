"use server";

import { deleteAccountDefault } from "@/lib/account/delete";
import { exportMyDataDefault } from "@/lib/account/export";

/** Supprime le compte de l'utilisateur connecté (Clerk, puis toutes ses données). Pas d'interface avant la phase 5. */
export async function deleteAccount() {
  return deleteAccountDefault();
}

/** Renvoie toutes les données de l'utilisateur connecté, sans email ni prénom de décideur. */
export async function exportMyData() {
  return exportMyDataDefault();
}
