import { useEffect, useMemo, useState } from "react";
import { carregarDados } from "../services/dados";
import type { DadosInvestRN } from "../services/dados";
import { calcularPerfil } from "../decision/perfil";
import { CATEGORIAS, SEGMENTOS } from "../decision/segmentos";
import ExploracaoComercial from "../components/ExploracaoComercial";
import useDadosLocais from "../components/useDadosLocais";
import { resumoLocal } from "../decision/analiseLocal";

interface Props {
  municipioReferencia: string;
  segmentoId: string;
  onSegmento: (id: string) => void;
  onAnalisarSegmento: (id: string) => void;
}

const inteiro = new Intl.NumberFormat("pt-BR");
const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const sinal = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
});
const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});
const compacta = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 2,
});

const campo =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100";
const painel =
  "min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm";

function Indicadores({
  titulo,
  itens,
}: {
  titulo: string;
  itens: { nome: string; valor: string; fonte: string }[];
}) {
  return (
    <article className={painel}>
      <h4 className="font-semibold text-slate-800">{titulo}</h4>
      <dl className="mt-2 divide-y divide-slate-100">
        {itens.map((i) => (
          <div
            key={i.nome}
            className="flex flex-wrap items-center justify-between gap-2 py-3"
          >
            <dt className="text-sm text-slate-600">
              {i.nome}
              <span className="mt-1 block text-xs text-slate-500">
                {i.fonte}
              </span>
            </dt>
            <dd className="text-right text-sm font-semibold tabular-nums text-[#102C28]">
              {i.valor}
            </dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

export default function PerfilMunicipal({
  municipioReferencia,
  onAnalisarSegmento,
  segmentoId,
  onSegmento,
}: Props) {
  const [dados, setDados] = useState<DadosInvestRN | null>(null);
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const [codigo, setCodigo] = useState(municipioReferencia);
  const [aba, setAba] = useState("Diagnóstico");

  const segmento = SEGMENTOS.find((s) => s.id === segmentoId) ?? SEGMENTOS[0]!;
  const local = useDadosLocais(codigo);
  const resumo = useMemo(
    () => (local.dados ? resumoLocal(local.dados, segmento) : null),
    [local.dados, segmento],
  );

  useEffect(() => {
    let ativo = true;
    carregarDados()
      .then((d) => {
        if (ativo) setDados(d);
      })
      .catch((e) => {
        if (ativo)
          setErro(
            e instanceof Error ? e.message : "Falha ao carregar os dados.",
          );
      });
    return () => {
      ativo = false;
    };
  }, [tentativa]);

  const municipios = useMemo(
    () =>
      [...(dados?.municipios ?? [])].sort((a, b) =>
        a.municipio.localeCompare(b.municipio, "pt-BR"),
      ),
    [dados],
  );

  const perfil = useMemo(
    () => (dados ? calcularPerfil(dados, codigo) : null),
    [dados, codigo],
  );

  if (erro) {
    return (
      <section role="alert" className="rounded-xl bg-red-50 p-5 text-red-800">
        {erro}{" "}
        <button
          type="button"
          className="underline"
          onClick={() => {
            setErro("");
            setTentativa((t) => t + 1);
          }}
        >
          Tentar novamente
        </button>
      </section>
    );
  }

  if (!dados) {
    return (
      <section role="status" className={painel}>
        Carregando indicadores municipais...
      </section>
    );
  }

  const m = perfil?.municipio;
  const total = segmento.cnaes.reduce(
    (n, c) => n + (dados.estabelecimentos[c]?.[codigo] ?? 0),
    0,
  );

  const abas = [
    "Diagnóstico",
    "Visão geral",
    "Mapa de oportunidades",
    "Sugestões de áreas",
    "Concorrentes",
  ];

  return (
    <div className="space-y-5">
      <section className={painel}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-800">
              Explore um município
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              A escolha nesta página não altera seu município no cabeçalho.
            </p>
          </div>

          <label className="block w-full text-xs font-medium text-slate-600 sm:w-72">
            Município em análise
            <select
              className={`${campo} mt-1`}
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
            >
              <option value="">Selecione um município</option>
              {municipios.map((item) => (
                <option key={item.codigo_ibge} value={item.codigo_ibge}>
                  {item.municipio}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {!perfil || !m ? (
        <section className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          Escolha uma cidade para conhecer seus indicadores e sua estrutura
          empresarial.
        </section>
      ) : (
        <>
          <section className={painel}>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="text-2xl font-bold text-[#102C28]">
                  {m.municipio}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Rio Grande do Norte · Código IBGE {m.codigo_ibge}
                </p>
              </div>

              <label className="w-full text-xs font-medium text-slate-600 sm:w-72">
                Segmento em análise
                <select
                  className={`${campo} mt-1`}
                  value={segmento.id}
                  onChange={(e) => onSegmento(e.target.value)}
                >
                  {CATEGORIAS.map((c) => (
                    <optgroup key={c} label={c}>
                      {SEGMENTOS.filter((s) => s.categoria === c).map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nome}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
            </div>

            <nav
              aria-label="Subseções do perfil municipal"
              className="mt-5 flex flex-wrap gap-x-4 gap-y-1 border-b border-slate-200"
            >
              {abas.map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-pressed={aba === a}
                  onClick={() => setAba(a)}
                  className={`border-b-2 px-2 py-3 text-sm font-medium ${
                    aba === a
                      ? "border-[#167D59] text-[#167D59]"
                      : "border-transparent text-slate-600 hover:text-[#167D59]"
                  }`}
                >
                  {a}
                </button>
              ))}
            </nav>
          </section>

          {aba === "Diagnóstico" && (
            <section className={painel}>
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                Perfil de mercado
              </p>
              <h4 className="mt-2 text-xl font-bold">
                {segmento.nome} em {m.municipio}
              </h4>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {[
                  ["CNPJs do segmento", inteiro.format(total)],
                  ["População", inteiro.format(m.populacao)],
                  [
                    "Habitantes por CNPJ",
                    total
                      ? inteiro.format(Math.round(m.populacao / total))
                      : "Não aplicável",
                  ],
                ].map(([n, v]) => (
                  <div key={n} className="rounded-lg bg-slate-50 p-4">
                    <p className="text-xs text-slate-500">{n}</p>
                    <p className="mt-1 text-2xl font-bold">{v}</p>
                  </div>
                ))}
              </div>

              <p className="mt-5 text-sm leading-7 text-slate-700">
                {m.municipio} possui {inteiro.format(m.populacao)} habitantes
                (IBGE, 2026), área de {decimal.format(m.area_km2)} km² (2025) e
                renda mediana domiciliar per capita de{" "}
                {moeda.format(m.renda_mediana_per_capita)} (Censo 2022). No
                segmento de {segmento.nome.toLocaleLowerCase("pt-BR")}, foram
                contabilizados {inteiro.format(total)} estabelecimentos com CNPJ
                ativo em outubro de 2026. O registro cadastral não comprova
                funcionamento atual.
              </p>

              <p className="mt-3 text-sm text-slate-700">
                A densidade cadastrada é de{" "}
                {decimal.format((total / m.populacao) * 10000)} estabelecimentos
                por 10 mil habitantes. Consulte as subseções para comparar os
                indicadores, explorar a distribuição territorial e consultar
                concorrentes comerciais.
              </p>

              <button
                type="button"
                className="mt-4 rounded-lg bg-[#167D59] px-4 py-2 text-sm font-semibold text-white"
                onClick={() => onAnalisarSegmento(segmento.id)}
              >
                Analisar ranking estadual
              </button>
            </section>
          )}

          {aba === "Visão geral" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    nome: "População residente",
                    valor: inteiro.format(m.populacao),
                    fonte: "IBGE · 2026",
                  },
                  {
                    nome: "Estabelecimentos empresariais",
                    valor: inteiro.format(perfil.estabelecimentos),
                    fonte: "Receita Federal · Out/2026",
                  },
                  {
                    nome: "Renda mediana per capita",
                    valor: moeda.format(m.renda_mediana_per_capita),
                    fonte: "IBGE · Censo 2022",
                  },
                  {
                    nome: "Atividades econômicas distintas",
                    valor: inteiro.format(perfil.atividades),
                    fonte: "CNAEs principais · Out/2026",
                  },
                ].map((i) => (
                  <article key={i.nome} className={painel}>
                    <p className="text-sm text-slate-500">{i.nome}</p>
                    <p className="mt-2 break-words text-2xl font-bold tabular-nums text-[#102C28]">
                      {i.valor}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">{i.fonte}</p>
                  </article>
                ))}
              </div>

              <div className="grid gap-4 xl:grid-cols-3">
                <Indicadores
                  titulo="Demografia"
                  itens={[
                    {
                      nome: "Área territorial",
                      valor: `${decimal.format(m.area_km2)} km²`,
                      fonte: "IBGE · 2025",
                    },
                    {
                      nome: "Densidade demográfica",
                      valor: `${decimal.format(m.densidade_demografica)} hab./km²`,
                      fonte: "População 2026 / área 2025",
                    },
                    {
                      nome: "Crescimento populacional",
                      valor: `${sinal.format(m.crescimento_populacional_pct)}%`,
                      fonte: "IBGE · 2024–2026",
                    },
                  ]}
                />

                <Indicadores
                  titulo="Economia e renda"
                  itens={[
                    {
                      nome: "PIB total",
                      valor: compacta.format(m.pib_total),
                      fonte: "IBGE · 2023",
                    },
                    {
                      nome: "PIB per capita",
                      valor: moeda.format(m.pib_per_capita),
                      fonte: "IBGE · 2023",
                    },
                    {
                      nome: "Renda média domiciliar per capita",
                      valor: moeda.format(m.renda_media_per_capita),
                      fonte: "IBGE · Censo 2022",
                    },
                  ]}
                />

                <Indicadores
                  titulo="Mercado de trabalho"
                  itens={[
                    {
                      nome: "Estoque de vínculos formais",
                      valor: inteiro.format(m.estoque_emprego_2026),
                      fonte: "Novo CAGED · Out/2026",
                    },
                    {
                      nome: "Variação absoluta do estoque",
                      valor: sinal.format(m.saldo_emprego_12_meses),
                      fonte: "Out/2025 a Out/2026",
                    },
                    {
                      nome: "Variação percentual do estoque",
                      valor:
                        m.estoque_emprego_2026 - m.saldo_emprego_12_meses > 0
                          ? `${sinal.format(
                              (m.saldo_emprego_12_meses /
                                (m.estoque_emprego_2026 -
                                  m.saldo_emprego_12_meses)) *
                                100,
                            )}%`
                          : "N/D",
                      fonte: "Out/2025 a Out/2026",
                    },
                  ]}
                />
              </div>

              <section className={painel}>
                <h4 className="font-semibold text-slate-800">
                  Referências estaduais
                </h4>
                <p className="mt-1 text-xs text-slate-500">
                  Taxas comparáveis, calculadas com os totais estaduais e a
                  população de cada território.
                </p>

                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[440px] text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-600">
                      <tr>
                        <th scope="col" className="px-3 py-3 text-left">
                          Indicador
                        </th>
                        <th scope="col" className="px-3 py-3 text-right">
                          {m.municipio}
                        </th>
                        <th scope="col" className="px-3 py-3 text-right">
                          RN
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {[
                        [
                          "Densidade demográfica (hab./km²)",
                          m.densidade_demografica,
                          perfil.estado.populacao / perfil.estado.area,
                        ],
                        [
                          "Estabelecimentos por mil habitantes",
                          (perfil.estabelecimentos / m.populacao) * 1000,
                          (perfil.estabelecimentosRN /
                            perfil.estado.populacao) *
                            1000,
                        ],
                        [
                          "Vínculos formais por mil habitantes",
                          (m.estoque_emprego_2026 / m.populacao) * 1000,
                          (perfil.estado.empregos / perfil.estado.populacao) *
                            1000,
                        ],
                        [
                          "Variação do estoque de empregos por mil habitantes",
                          m.saldo_emprego_por_mil_habitantes,
                          (perfil.estado.saldo / perfil.estado.populacao) *
                            1000,
                        ],
                      ].map(([nome, localValor, rn]) => (
                        <tr key={String(nome)}>
                          <th
                            scope="row"
                            className="px-3 py-3 text-left font-normal text-slate-600"
                          >
                            {nome}
                          </th>
                          <td className="px-3 py-3 text-right font-semibold tabular-nums">
                            {decimal.format(Number(localValor))}
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums text-slate-600">
                            {decimal.format(Number(rn))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="mt-3 text-xs text-slate-500">
                  Fontes: IBGE (população 2026, área 2025), Receita Federal e
                  Novo CAGED (outubro/2026; variação desde outubro/2025).
                </p>
              </section>
            </>
          )}

          {(aba === "Mapa de oportunidades" || aba === "Concorrentes") && (
            <>
              {aba === "Concorrentes" && (
                <section className={painel}>
                  <h4 className="font-semibold">
                    Principais atividades do segmento
                  </h4>

                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className="p-3 text-left">
                            Atividade econômica (CNAE principal)
                          </th>
                          <th className="p-3 text-right">Quantidade</th>
                        </tr>
                      </thead>
                      <tbody>
                        {segmento.cnaes.map((c) => (
                          <tr key={c} className="border-b border-slate-100">
                            <td className="p-3">
                              {dados.atividades.find(
                                (a) => a.cnae_principal === c,
                              )?.descricao_cnae ?? c}{" "}
                              <span className="text-xs text-slate-500">
                                ({c})
                              </span>
                            </td>
                            <td className="p-3 text-right">
                              {inteiro.format(
                                dados.estabelecimentos[c]?.[codigo] ?? 0,
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <p className="mt-3 text-xs text-slate-500">
                    Receita Federal · Out/2026. A lista comercial abaixo é
                    independente; porte e idade dos locais da Overture não estão
                    disponíveis de forma vinculada.
                  </p>
                </section>
              )}

              <ExploracaoComercial
                municipio={m}
                segmento={segmento}
                visivel
                lista={aba === "Concorrentes"}
              />
            </>
          )}

          {aba === "Sugestões de áreas" && (
            <>
              <ExploracaoComercial
                municipio={m}
                segmento={segmento}
                visivel
                sugestoes
                iniciarConcentracao
              />

              <section className={painel}>
                <h4 className="font-semibold">
                  Distribuição cadastral por bairro
                </h4>
                <p className="mt-2 text-xs text-slate-500">
                  Fonte independente: Receita Federal, outubro/2026. Inclui
                  CNPJs sem coordenadas.
                </p>

                {local.carregando ? (
                  <p>Carregando…</p>
                ) : !resumo ? (
                  <p className="mt-3 text-sm">
                    Agregados cadastrais não disponíveis.
                  </p>
                ) : (
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className="p-3 text-left">Bairro declarado</th>
                          <th className="p-3 text-right">CNPJs</th>
                        </tr>
                      </thead>
                      <tbody>
                        {resumo.bairros.map((b) => (
                          <tr
                            key={b.nome}
                            className="border-b border-slate-100"
                          >
                            <td className="p-3">{b.nome}</td>
                            <td className="p-3 text-right">
                              {inteiro.format(b.total)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}
