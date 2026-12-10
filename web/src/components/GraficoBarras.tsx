import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import * as echarts from "echarts/core";
import { BarChart } from "echarts/charts";
import type { BarSeriesOption } from "echarts/charts";
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
} from "echarts/components";
import type {
  GridComponentOption,
  TooltipComponentOption,
  LegendComponentOption,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";

echarts.use([
  BarChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  CanvasRenderer,
]);

type Opcao = echarts.ComposeOption<
  | BarSeriesOption
  | GridComponentOption
  | TooltipComponentOption
  | LegendComponentOption
>;

interface Serie {
  nome: string;
  valores: number[];
  cor?: string;
  cores?: string[];
}

interface GraficoBarrasProps {
  titulo: string;
  descricao: string;
  fonte: string;
  categorias: string[];
  series: Serie[];
  horizontal?: boolean;
  decimais?: number;
  altura?: number;
  children?: ReactNode;
}

export default function GraficoBarras({
  titulo,
  descricao,
  fonte,
  categorias,
  series,
  horizontal = false,
  decimais = 0,
  altura = 260,
  children,
}: GraficoBarrasProps) {
  const elementoRef = useRef<HTMLDivElement>(null);
  const temDados = categorias.length > 0 && series.length > 0;

  useEffect(() => {
    const elemento = elementoRef.current;
    if (!elemento || !temDados) return;

    const formatador = new Intl.NumberFormat("pt-BR", {
      maximumFractionDigits: decimais,
    });
    const formatar = (valor: unknown) => formatador.format(Number(valor));
    const grafico = echarts.init(elemento);
    let larguraAnterior = -1;

    const atualizar = () => {
      const largura = elemento.clientWidth;
      if (largura === 0) return;
      grafico.resize();
      if (largura === larguraAnterior) return;
      larguraAnterior = largura;

      const temLegenda = series.length > 1;
      const larguraRotulo = Math.min(400, Math.floor(largura * 0.43));
      const eixoCategoria = {
        type: "category" as const,
        data: categorias,
        inverse: horizontal,
        axisTick: { show: false },
        axisLine: { lineStyle: { color: "#CBD5E1" } },
        axisLabel: {
          color: "#475569",
          fontSize: largura < 420 ? 10 : 11,
          interval: 0,
          margin: 8,
          width: horizontal
            ? larguraRotulo
            : Math.max(30, Math.floor((largura - 80) / categorias.length) - 5),
          overflow: (horizontal && largura >= 800 ? "break" : "truncate") as
            | "break"
            | "truncate",
          lineHeight: 14,
        },
      };
      const eixoValor = {
        type: "value" as const,
        min: 0,
        minInterval: decimais === 0 ? 1 : 0,
        axisLabel: { color: "#64748B", fontSize: 10, formatter: formatar },
        splitLine: { lineStyle: { color: "#E2E8F0", type: "dashed" as const } },
      };

      const opcao: Opcao = {
        animationDuration: 250,
        textStyle: { fontFamily: "Inter, system-ui, sans-serif" },
        tooltip: {
          trigger: "axis",
          renderMode: "richText",
          confine: true,
          axisPointer: { type: "shadow" },
          valueFormatter: formatar,
        },
        legend: {
          show: temLegenda,
          top: 0,
          left: "center",
          selectedMode: false,
          textStyle: { fontSize: 11, color: "#475569" },
        },
        grid: {
          top: temLegenda ? 42 : 25,
          bottom: horizontal ? 27 : 45,
          left: horizontal ? larguraRotulo + 14 : 68,
          right: horizontal ? 64 : 22,
        },
        xAxis: horizontal ? eixoValor : eixoCategoria,
        yAxis: horizontal ? eixoCategoria : eixoValor,
        series: series.map(
          (serie, i): BarSeriesOption => ({
            name: serie.nome,
            type: "bar",
            data: serie.valores.map((valor, j) => ({
              value: valor,
              itemStyle: {
                color:
                  serie.cores?.[j] ??
                  serie.cor ??
                  (i === 0 ? "#167D59" : "#94A3B8"),
              },
            })),
            barMaxWidth: horizontal ? 19 : 48,
            itemStyle: {
              color: serie.cor ?? (i === 0 ? "#167D59" : "#94A3B8"),
              borderRadius: horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0],
            },
            label: {
              show: true,
              position: horizontal ? "right" : "top",
              color: "#334155",
              fontSize: 10,
              formatter: (params) => formatar(params.value),
            },
          }),
        ),
      };
      grafico.setOption(opcao, { notMerge: true });
    };

    atualizar();
    const observador = new ResizeObserver(atualizar);
    observador.observe(elemento);
    return () => {
      observador.disconnect();
      grafico.dispose();
    };
  }, [categorias, series, horizontal, decimais, temDados]);

  return (
    <article className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-3">
        <h4 className="text-base font-semibold text-slate-800">{titulo}</h4>
        <p className="mt-1 text-xs text-slate-500">{descricao}</p>
      </div>
      {children}
      {temDados ? (
        <div
          ref={elementoRef}
          role="img"
          aria-label={`${titulo}. ${series.map((s) => `${s.nome}: ${categorias.map((c, i) => `${c}: ${s.valores[i]}`).join("; ")}`).join(". ")}`}
          className="w-full min-w-0"
          style={{ height: altura }}
        />
      ) : (
        <div
          className="flex items-center justify-center text-sm text-slate-500"
          style={{ height: altura }}
        >
          Nenhum dado disponível.
        </div>
      )}
      <p className="mt-auto border-t border-slate-100 pt-3 text-xs text-slate-500">
        Fonte: {fonte}
      </p>
    </article>
  );
}
