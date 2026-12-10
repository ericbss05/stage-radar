import { ImageResponse } from "next/og";
import { SITE } from "@/lib/constants/site";

export const alt = `${SITE.name} · ${SITE.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Image de partage (réseaux sociaux, messageries), générée au build. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", background: "#0b0b0c", color: "#fff", display: "flex", flexDirection: "column", justifyContent: "center", padding: 96 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 40, fontWeight: 600 }}>
          <div style={{ width: 28, height: 28, borderRadius: 28, background: "#ff6b1a" }} />
          {SITE.name}
        </div>
        <div style={{ marginTop: 40, fontSize: 84, fontWeight: 600, lineHeight: 1.05, letterSpacing: -2, maxWidth: 980 }}>
          Toutes les offres de stage ne sont pas publiées. Trouve où ça recrute près de toi.
        </div>
        <div style={{ marginTop: 36, fontSize: 32, color: "rgba(255,255,255,0.65)" }}>Stage et alternance · gratuit</div>
      </div>
    ),
    size,
  );
}
