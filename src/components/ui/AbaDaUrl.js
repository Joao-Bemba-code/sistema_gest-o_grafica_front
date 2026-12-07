"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";

// Mantém a aba aberta em sintonia com ?tab=… — é o que permite ao submenu da
// lateral trocar a aba sem recarregar a página. Usar dentro de <Suspense>,
// como exige o useSearchParams do Next.
export default function AbaDaUrl({ valores = [], setAba }) {
  const params = useSearchParams();
  const tab = params.get("tab");

  useEffect(() => {
    if (!tab || !setAba) return;
    if (valores.length && !valores.includes(tab)) return;
    setAba(tab);
  }, [tab, valores, setAba]);

  return null;
}
