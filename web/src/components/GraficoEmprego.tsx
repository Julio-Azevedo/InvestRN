import GraficoBarras from "./GraficoBarras";

interface GraficoEmpregoProps {
  local: string;
  estoque2025: number;
  estoque2026: number;
}

const numero = new Intl.NumberFormat("pt-BR");
const saldoFormatado = new Intl.NumberFormat("pt-BR", {
  signDisplay: "exceptZero",
});
const percentual = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
});

export default function GraficoEmprego({
  local,
  estoque2025,
  estoque2026,
}: GraficoEmpregoProps) {
  const saldo = estoque2026 - estoque2025;
  const variacao = estoque2025 > 0 ? saldo / estoque2025 : null;
  const cor =
    saldo > 0
      ? "text-emerald-700"
      : saldo < 0
        ? "text-red-600"
        : "text-slate-600";

  return (
    <GraficoBarras
      titulo="Mercado de trabalho formal"
      descricao={`Comparação do estoque de empregos em ${local}`}
      fonte="Novo CAGED · Outubro de 2025 e outubro de 2026"
      categorias={["Out/2025", "Out/2026"]}
      series={[
        {
          nome: "Vínculos formais",
          valores: [estoque2025, estoque2026],
          cores: ["#94A3B8", "#167D59"],
        },
      ]}
      altura={260}
    >
      <div className="mb-3 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3">
        <div className="min-w-0">
          <p className="text-xs text-slate-500">Estoque atual</p>
          <p className="mt-1 text-lg font-bold text-slate-800 tabular-nums">
            {numero.format(estoque2026)}
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-xs text-slate-500">Saldo em 12 meses</p>
          <p className={`mt-1 text-lg font-bold tabular-nums ${cor}`}>
            {saldoFormatado.format(saldo)}
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-xs text-slate-500">Variação em 12 meses</p>
          <p
            className={`mt-1 text-lg font-bold tabular-nums ${variacao === null ? "text-slate-600" : cor}`}
          >
            {variacao === null ? "N/D" : percentual.format(variacao)}
          </p>
        </div>
      </div>
    </GraficoBarras>
  );
}
