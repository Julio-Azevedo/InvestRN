import { useEffect, useMemo, useState } from "react";
import { carregarDados } from "../services/dados";
import type { DadosInvestRN } from "../services/dados";
import GraficoAtividades from "../components/GraficoAtividades";
import GraficoEmprego from "../components/GraficoEmprego";
import GraficoBarras from "../components/GraficoBarras";

interface VisaoGeralProps {
  municipioSelecionado: string;
}

interface IndicadorProps {
  titulo: string;
  valor: string;
  descricao: string;
}

const numero = new Intl.NumberFormat("pt-BR");
const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});
const moedaCompacta = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 2,
});

const FAIXAS = [
  { nome: "Até 4.999", limite: 5000 },
  { nome: "5 a <10 mil", limite: 10000 },
  { nome: "10 a <20 mil", limite: 20000 },
  { nome: "20 a <50 mil", limite: 50000 },
  { nome: "50 a <100 mil", limite: 100000 },
  { nome: "100 mil ou +", limite: Infinity },
];

function Indicador({ titulo, valor, descricao }: IndicadorProps) {
  return (
    <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{titulo}</p>
      <p className="mt-3 text-3xl font-bold tracking-tight text-[#102C28] tabular-nums">
        {valor}
      </p>
      <p className="mt-3 text-xs text-slate-500">{descricao}</p>
    </article>
  );
}

function principais(itens: { nome: string; quantidade: number }[]) {
  return itens
    .filter((item) => item.quantidade > 0)
    .sort(
      (a, b) =>
        b.quantidade - a.quantidade || a.nome.localeCompare(b.nome, "pt-BR"),
    )
    .slice(0, 10);
}

function calcularPanorama(dados: DadosInvestRN) {
  const totaisMunicipais = new Map<string, number>();
  const atividades = dados.atividades.map((atividade) => {
    const grupo = dados.estabelecimentos[atividade.cnae_principal] ?? {};
    let quantidade = 0;
    for (const [codigo, valor] of Object.entries(grupo)) {
      quantidade += valor;
      totaisMunicipais.set(codigo, (totaisMunicipais.get(codigo) ?? 0) + valor);
    }
    return { nome: atividade.descricao_cnae, quantidade };
  });
  const faixas = FAIXAS.map(() => 0);
  let populacao = 0;
  let emprego2025 = 0;
  let emprego2026 = 0;
  let pib = 0;
  let area = 0;
  for (const m of dados.municipios) {
    populacao += m.populacao;
    emprego2026 += m.estoque_emprego_2026;
    emprego2025 += m.estoque_emprego_2026 - m.saldo_emprego_12_meses;
    pib += m.pib_total;
    area += m.area_km2;
    const indice = FAIXAS.findIndex((f) => m.populacao < f.limite);
    if (indice >= 0) faixas[indice] = (faixas[indice] ?? 0) + 1;
  }
  return {
    totaisMunicipais,
    populacao,
    emprego2025,
    emprego2026,
    pib,
    area,
    faixas,
    estabelecimentos: atividades.reduce(
      (soma, item) => soma + item.quantidade,
      0,
    ),
    atividades: principais(atividades),
    municipios: dados.municipios.map((m) => ({
      nome: m.municipio,
      quantidade: totaisMunicipais.get(m.codigo_ibge) ?? 0,
      populacao: m.populacao,
    })),
  };
}

function Complementares({ itens }: { itens: IndicadorProps[] }) {
  return (
    <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h4 className="text-base font-semibold text-slate-800">
        Indicadores complementares
      </h4>
      <dl className="mt-3 divide-y divide-slate-100">
        {itens.map((item) => (
          <div
            key={item.titulo}
            className="flex flex-wrap items-center justify-between gap-2 py-3"
          >
            <dt className="text-sm text-slate-600">
              {item.titulo}
              <span className="mt-1 block text-xs text-slate-500">
                {item.descricao}
              </span>
            </dt>
            <dd className="font-semibold text-[#102C28] tabular-nums">
              {item.valor}
            </dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

export default function VisaoGeral({ municipioSelecionado }: VisaoGeralProps) {
  const [dados, setDados] = useState<DadosInvestRN | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [modoConcentracao, setModoConcentracao] = useState<"total" | "taxa">(
    "total",
  );

  useEffect(() => {
    let ativo = true;
    carregarDados()
      .then((resultado) => {
        if (ativo) setDados(resultado);
      })
      .catch((e) => {
        if (ativo)
          setErro(
            e instanceof Error
              ? e.message
              : "Não foi possível carregar os dados.",
          );
      });
    return () => {
      ativo = false;
    };
  }, []);

  const estado = useMemo(
    () => (dados ? calcularPanorama(dados) : null),
    [dados],
  );
  const municipio = dados?.municipios.find(
    (m) => m.codigo_ibge === municipioSelecionado,
  );
  const atividadesMunicipais = useMemo(() => {
    if (!dados || !municipio) return [];
    return dados.atividades
      .map((atividade) => ({
        nome: atividade.descricao_cnae,
        quantidade:
          dados.estabelecimentos[atividade.cnae_principal]?.[
            municipio.codigo_ibge
          ] ?? 0,
      }))
      .filter((item) => item.quantidade > 0);
  }, [dados, municipio]);

  if (erro)
    return (
      <section
        role="alert"
        className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-800"
      >
        Erro ao carregar os dados: {erro}
      </section>
    );
  if (!dados || !estado)
    return (
      <section
        role="status"
        className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500"
      >
        Carregando indicadores...
      </section>
    );

  const totalMunicipal = municipio
    ? (estado.totaisMunicipais.get(municipio.codigo_ibge) ?? 0)
    : 0;
  const porMil = (quantidade: number, populacao: number) =>
    (quantidade / populacao) * 1000;
  const concentracao = principais(
    estado.municipios.map((m) => ({
      nome: m.nome,
      quantidade:
        modoConcentracao === "total"
          ? m.quantidade
          : porMil(m.quantidade, m.populacao),
    })),
  );

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <div>
          <h3 className="text-xl font-bold text-slate-800">
            Panorama municipal
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            {municipio
              ? `${municipio.municipio} — Rio Grande do Norte`
              : "Indicadores econômicos e demográficos do seu município."}
          </p>
        </div>
        {municipio ? (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Indicador
                titulo="População residente"
                valor={numero.format(municipio.populacao)}
                descricao="IBGE · Estimativa de 2026"
              />
              <Indicador
                titulo="Estabelecimentos empresariais"
                valor={numero.format(totalMunicipal)}
                descricao="Receita Federal · Outubro/2026"
              />
              <Indicador
                titulo="Renda mediana per capita"
                valor={moeda.format(municipio.renda_mediana_per_capita)}
                descricao="IBGE · Censo Demográfico 2022"
              />
              <Indicador
                titulo="Empregos formais"
                valor={numero.format(municipio.estoque_emprego_2026)}
                descricao="Novo CAGED · Outubro/2026"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <GraficoAtividades
                titulo="Principais atividades econômicas"
                descricao={`Atividades com mais estabelecimentos em ${municipio.municipio}`}
                dados={principais(atividadesMunicipais)}
              />
              <GraficoEmprego
                local={municipio.municipio}
                estoque2025={
                  municipio.estoque_emprego_2026 -
                  municipio.saldo_emprego_12_meses
                }
                estoque2026={municipio.estoque_emprego_2026}
              />
              <GraficoBarras
                titulo="Município x estado"
                descricao="Estabelecimentos e vínculos formais por mil habitantes"
                fonte="IBGE · 2026; Receita Federal e Novo CAGED · Outubro/2026"
                categorias={["Estabelecimentos", "Vínculos formais"]}
                series={[
                  {
                    nome: municipio.municipio,
                    valores: [
                      porMil(totalMunicipal, municipio.populacao),
                      porMil(
                        municipio.estoque_emprego_2026,
                        municipio.populacao,
                      ),
                    ],
                    cor: "#167D59",
                  },
                  {
                    nome: "RN",
                    valores: [
                      porMil(estado.estabelecimentos, estado.populacao),
                      porMil(estado.emprego2026, estado.populacao),
                    ],
                    cor: "#94A3B8",
                  },
                ]}
                decimais={1}
                altura={235}
              />
              <Complementares
                itens={[
                  {
                    titulo: "PIB municipal",
                    valor: moedaCompacta.format(municipio.pib_total),
                    descricao: "IBGE · 2023",
                  },
                  {
                    titulo: "Densidade demográfica",
                    valor: `${decimal.format(municipio.densidade_demografica)} hab./km²`,
                    descricao: "IBGE · População 2026 e área 2025",
                  },
                  {
                    titulo: "Crescimento populacional",
                    valor: `${decimal.format(municipio.crescimento_populacional_pct)}%`,
                    descricao: "IBGE · 2024 a 2026",
                  },
                  {
                    titulo: "Atividades econômicas",
                    valor: numero.format(atividadesMunicipais.length),
                    descricao: "CNAEs principais presentes · Outubro/2026",
                  },
                ]}
              />
            </div>
          </>
        ) : (
          <div className="flex min-h-36 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center">
            <h4 className="font-semibold text-slate-700">
              Conheça os indicadores da sua cidade
            </h4>
            <p className="mt-2 text-sm text-slate-500">
              Selecione um município no cabeçalho para visualizar seu panorama.
            </p>
          </div>
        )}
      </section>
      <hr className="border-slate-200" />
      <section className="space-y-4">
        <div>
          <h3 className="text-xl font-bold text-slate-800">
            Panorama estadual
          </h3>
          <p className="mt-1 text-sm text-slate-500">Rio Grande do Norte</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Indicador
            titulo="Municípios"
            valor={numero.format(dados.municipios.length)}
            descricao="Cobertura territorial do RN"
          />
          <Indicador
            titulo="População residente"
            valor={numero.format(estado.populacao)}
            descricao="IBGE · Estimativa de 2026"
          />
          <Indicador
            titulo="Estabelecimentos empresariais"
            valor={numero.format(estado.estabelecimentos)}
            descricao="Receita Federal · Outubro/2026"
          />
          <Indicador
            titulo="Atividades econômicas"
            valor={numero.format(dados.atividades.length)}
            descricao="CNAEs principais presentes no RN"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <GraficoAtividades
            titulo="Principais atividades econômicas"
            descricao="Atividades com mais estabelecimentos no Rio Grande do Norte"
            dados={estado.atividades}
          />
          <GraficoBarras
            titulo="Concentração empresarial"
            descricao="Os 10 municípios com maior quantidade ou taxa de estabelecimentos"
            fonte={
              modoConcentracao === "total"
                ? "Receita Federal · Outubro/2026"
                : "Receita Federal · Outubro/2026; IBGE · 2026"
            }
            categorias={concentracao.map((m) => m.nome)}
            series={[
              {
                nome:
                  modoConcentracao === "total"
                    ? "Estabelecimentos"
                    : "Estabelecimentos por mil habitantes",
                valores: concentracao.map((m) => m.quantidade),
              },
            ]}
            horizontal
            decimais={modoConcentracao === "total" ? 0 : 1}
            altura={325}
          >
            <div
              className="mb-2 flex flex-wrap gap-2"
              role="group"
              aria-label="Medida de concentração empresarial"
            >
              {(
                [
                  { id: "total", nome: "Quantidade total" },
                  { id: "taxa", nome: "Por mil habitantes" },
                ] as const
              ).map((opcao) => (
                <button
                  key={opcao.id}
                  type="button"
                  aria-pressed={modoConcentracao === opcao.id}
                  onClick={() => setModoConcentracao(opcao.id)}
                  className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium ${modoConcentracao === opcao.id ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}
                >
                  {opcao.nome}
                </button>
              ))}
            </div>
          </GraficoBarras>
          <GraficoBarras
            titulo="Distribuição populacional"
            descricao="Número de municípios por faixa de habitantes"
            fonte="IBGE · Estimativa de 2026"
            categorias={FAIXAS.map((f) => f.nome)}
            series={[{ nome: "Municípios", valores: estado.faixas }]}
            altura={300}
          />
          <GraficoEmprego
            local="Rio Grande do Norte"
            estoque2025={estado.emprego2025}
            estoque2026={estado.emprego2026}
          />
          <Complementares
            itens={[
              {
                titulo: "PIB estadual",
                valor: moedaCompacta.format(estado.pib),
                descricao: "Soma dos PIBs municipais · IBGE 2023",
              },
              {
                titulo: "Densidade demográfica estadual",
                valor: `${decimal.format(estado.populacao / estado.area)} hab./km²`,
                descricao: "IBGE · População 2026 e área 2025",
              },
            ]}
          />
        </div>
      </section>
    </div>
  );
}
