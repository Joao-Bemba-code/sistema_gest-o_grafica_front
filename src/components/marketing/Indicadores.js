import KpiCard from "@/components/ui/KpiCard";

// Faixa de indicadores no topo das abas de Marketing: grelha de 4 KPI cards.
// `itens` segue a API do KpiCard (icon, label, value, unit, badge, barPct, tone)
// e cada item precisa de uma `chave` única.
export default function Indicadores({ rotulo, itens }) {
  return (
    <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4" aria-label={rotulo}>
      {itens.map(({ chave, ...card }) => (
        <KpiCard key={chave} {...card} />
      ))}
    </section>
  );
}
