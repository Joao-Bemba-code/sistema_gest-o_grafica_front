"use client";

import { Suspense, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Icon from "@/components/Icon";
import AbaDaUrl from "@/components/ui/AbaDaUrl";
import LeadsTab from "@/components/marketing/LeadsTab";
import CampanhasTab from "@/components/marketing/CampanhasTab";
import CatalogosTab from "@/components/marketing/CatalogosTab";
import RedesSociaisTab from "@/components/marketing/RedesSociaisTab";

const TABS = [
  { id: "leads", label: "Leads & Triagem", icon: "person_search", comp: LeadsTab },
  { id: "campanhas", label: "Campanhas & Divulgação", icon: "rocket_launch", comp: CampanhasTab },
  { id: "catalogos", label: "Catálogos & Portefólio B2", icon: "category", comp: CatalogosTab },
  { id: "redes-sociais", label: "Redes Sociais", icon: "share", comp: RedesSociaisTab },
];

const IDS_ABAS = TABS.map((t) => t.id);

const tabBase = "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors";
const tabAtiva = "bg-accent text-foreground";
const tabInativa = "text-muted-foreground hover:bg-accent/60 hover:text-foreground";

export default function MarketingPage() {
  const router = useRouter();
  const pathname = usePathname();
  const [aba, setAba] = useState("leads");
  const TabAtiva = TABS.find((t) => t.id === aba)?.comp || LeadsTab;

  // Trocar de aba mantém o URL (e o submenu da lateral) em sintonia.
  const abrirAba = (id) => {
    setAba(id);
    router.replace(`${pathname}?tab=${id}`, { scroll: false });
  };

  // O submenu da lateral troca a aba por URL: /marketing?tab=campanhas.

  const tabsBar = (
    <div className="flex flex-wrap items-center gap-1">
      <Suspense fallback={null}>
        <AbaDaUrl valores={IDS_ABAS} setAba={setAba} />
      </Suspense>
      {TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => abrirAba(t.id)}
          aria-pressed={aba === t.id}
          className={`${tabBase} ${aba === t.id ? tabAtiva : tabInativa}`}
        >
          <Icon name={t.icon} className="text-base" /> {t.label}
        </button>
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Marketing</h1>
          <p className="mt-1 text-xs font-medium text-muted-foreground">
            Leads & Triagem (SLA ≤ 24h), campanhas, catálogos e redes sociais.
          </p>
        </div>
      </div>

      {tabsBar}

      <TabAtiva />
    </div>
  );
}