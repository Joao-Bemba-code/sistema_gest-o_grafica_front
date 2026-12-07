"use client";

import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import Icon from "@/components/Icon";

// Painel de detalhes de um registo de Marketing, com o PDF do próprio registo.
// Segue o mesmo padrão das fichas dos restantes módulos: clicar na linha mostra
// as informações e a partir daí gera-se o PDF individual.
export default function FichaModal({ open, onClose, titulo, campos = [], onPdf }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={titulo || "Detalhes do registo"}
      icon="description"
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Fechar</Button>
          <Button onClick={onPdf}>
            <Icon name="picture_as_pdf" className="text-lg" /> PDF deste registo
          </Button>
        </>
      }
    >
      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
        {(campos || []).map((c, i) => (
          <div key={`${c.label}-${i}`} className="min-w-0 border-b border-border/60 pb-2">
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {c.label}
            </dt>
            <dd className="mt-0.5 whitespace-pre-line break-words text-sm text-foreground">
              {c.valor === null || c.valor === undefined || c.valor === "" ? "—" : String(c.valor)}
            </dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}
