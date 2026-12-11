import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useStore } from "@/lib/store";
import { monthFr, posteLabel, titleFor } from "@/lib/data";

export function SendDialog({ id, onClose, onNeedPermission }: { id: string | null; onClose: () => void; onNeedPermission: () => void }) {
  const { byId, A, P, famFor, send, account } = useStore();
  const c = id ? byId(id) : undefined;
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [err, setErr] = useState("");
  const gen = c?.lookup?.contact?.kind === "generic";

  useEffect(() => {
    if (!c) return;
    if (!A.send) { onNeedPermission(); return; }
    const job = P.jobs[0] ? posteLabel(P.jobs[0]) : "";
    setSubject(`Candidature ${P.type.toLowerCase()} ${job} · à partir de ${monthFr(P.start.slice(0, 7))}`);
    setBody(`${gen ? "Bonjour," : "Bonjour {prénom},"}\n\nÉtudiant·e en master à Burgundy School of Business, je recherche un ${P.type.toLowerCase()} de ${P.months} en ${job}, à partir de ${monthFr(P.start.slice(0, 7))}.\n\nL’activité de ${c.name} (${c.naf.toLowerCase()}) correspond à mon projet, et je serais ravi·e d’échanger quelques minutes avec vous.\n\n${gen ? "Pourriez-vous transmettre ma candidature à la personne en charge du recrutement ?\n\n" : ""}${P.cv && A.cv ? "Vous trouverez mon CV en pièce jointe.\n\n" : ""}Bien cordialement,\n${account.name}`);
    setErr("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!c || !A.send) return null;
  const role = titleFor(c, famFor(c));
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="p-6 sm:p-7">
        <DialogTitle>Envoyer ma candidature</DialogTitle>
        <p className="muted mt-1 text-[14px]">À : <b className="font-medium text-ink dark:text-white">{gen ? "Adresse générale" : role} · {c.name}</b> · adresse non affichée</p>
        <Label className="mt-5" htmlFor="send-subject">Objet</Label>
        <Input id="send-subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
        <Label className="mt-4" htmlFor="send-body">Message</Label>
        <Textarea id="send-body" value={body} onChange={(e) => setBody(e.target.value)} />
        <p className="mt-3 text-[14px]">
          {P.cv && A.cv ? `Pièce jointe : ${P.cv} (ton CV d’origine).` : P.cv ? "CV non joint (autorisation désactivée dans les paramètres)." : "Aucun CV joint : ajoute-le dans Mon profil pour de meilleures chances."}
        </p>
        <p className="muted mt-2 text-[12px] leading-[1.5]">« {"{prénom}"} » est complété automatiquement à l’envoi. Le message part de Stage Radar, les réponses arrivent sur ton adresse. Le destinataire peut refuser tout nouveau message en un clic.</p>
        <p className="mt-2 text-[14px] font-medium" role="alert">{err}</p>
        <div className="mt-5 flex items-center gap-4">
          <Button onClick={() => { if (!body.trim() || !subject.trim()) return setErr("L’objet et le message ne peuvent pas être vides."); send(c.id); onClose(); }}>Envoyer</Button>
          <button type="button" className="linkbtn" onClick={onClose}>Annuler</button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
