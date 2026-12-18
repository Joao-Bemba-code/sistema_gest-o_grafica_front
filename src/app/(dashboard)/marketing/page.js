"use client";

import { Suspense, useState } from "react";
import AbaDaUrl from "@/components/ui/AbaDaUrl";
import LeadsTab from "@/components/marketing/LeadsTab";
import CampanhasTab from "@/components/marketing/CampanhasTab";
import CatalogosTab from "@/components/marketing/CatalogosTab";
import RedesSociaisTab from "@/components/marketing/RedesSociaisTab";

const TABS = [
  { id: "leads", comp: LeadsTab },
  { id: "campanhas", comp: CampanhasTab },
  { id: "catalogos", comp: CatalogosTab },
  { id: "redes-sociais", comp: RedesSociaisTab },
];

const IDS_ABAS = TABS.map((t) => t.id);

export default function MarketingPage() {
  const [aba, setAba] = useState("leads");
  const TabAtiva = TABS.find((t) => t.id === aba)?.comp || LeadsTab;

  return (
    <div className="space-y-4">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Marketing</h1>
      </div>

      {/* O submenu da lateral troca a aba por URL: /marketing?tab=campanhas. */}
      <Suspense fallback={null}>
        <AbaDaUrl valores={IDS_ABAS} setAba={setAba} />
      </Suspense>

      <TabAtiva />
    </div>
  );
}
