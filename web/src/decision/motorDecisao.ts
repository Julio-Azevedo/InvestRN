import { calcularAHP } from "./ahp.ts";

import { ORDEM_CRITERIOS, normalizarIndicadores } from "./normalizacao.ts";

import type { Indicadores } from "./normalizacao.ts";

import type { DadosInvestRN } from "../services/dados.ts";

export function gerarRanking(
  dados: DadosInvestRN,
  cnae: string,
  matriz?: number[][],
) {
  const n = ORDEM_CRITERIOS.length;

  // Configuração inicial: critérios igualmente importantes
  const matrizAHP = matriz ?? Array.from({ length: n }, () => Array(n).fill(1));

  if (matrizAHP.length !== n || matrizAHP.some((linha) => linha.length !== n)) {
    throw new Error("Dimensões da matriz AHP inválidas.");
  }

  // Calcular os pesos
  const ahp = calcularAHP(matrizAHP);

  if (!ahp.consistente) {
    throw new Error(
      `Julgamentos inconsistentes: CR = ${(ahp.cr * 100).toFixed(2)}%`,
    );
  }

  // Identificar a atividade econômica selecionada
  const atividade = dados.atividades.find((a) => a.cnae_principal === cnae);

  if (!atividade) {
    throw new Error("CNAE não encontrado.");
  }

  const estabelecimentos = dados.estabelecimentos[cnae] ?? {};

  // Calcular os indicadores de concorrência
  const base = dados.municipios.map((municipio) => {
    const quantidade = estabelecimentos[municipio.codigo_ibge] ?? 0;

    const populacao = municipio.populacao;

    return {
      ...municipio,

      estabelecimentos_ativos: quantidade,

      densidade_concorrentes: (quantidade / populacao) * 10000,

      densidade_competitiva_projetada: ((quantidade + 1) / populacao) * 10000,

      habitantes_por_estabelecimento_projetado: populacao / (quantidade + 1),
    };
  });

  // Normalizar os indicadores
  const notas = normalizarIndicadores(base);

  // Associar cada peso ao seu critério
  const pesos = Object.fromEntries(
    ORDEM_CRITERIOS.map((criterio, i) => [criterio, ahp.pesos[i]]),
  ) as Indicadores;

  // Calcular o IAE de cada município
  const ranking = base.map((municipio, i) => {
    const notasMunicipio = notas[i]!;

    const contribuicoes = {} as Indicadores;

    let iae = 0;

    for (const criterio of ORDEM_CRITERIOS) {
      const contribuicao = notasMunicipio[criterio] * pesos[criterio] * 100;

      contribuicoes[criterio] = contribuicao;

      iae += contribuicao;
    }

    return {
      ...municipio,
      notas: notasMunicipio,
      contribuicoes,
      iae,
      posicao: 0,
    };
  });

  // Ordenar os municípios por atratividade
  ranking.sort(
    (a, b) => b.iae - a.iae || a.codigo_ibge.localeCompare(b.codigo_ibge),
  );

  // Atribuir posições, preservando empates
  ranking.forEach((municipio, i) => {
    const anterior = ranking[i - 1];

    municipio.posicao =
      anterior && municipio.iae === anterior.iae ? anterior.posicao : i + 1;
  });

  return {
    ranking,
    pesos,
    cr: ahp.cr,
    atividade: atividade.descricao_cnae,
    cnae,
  };
}
