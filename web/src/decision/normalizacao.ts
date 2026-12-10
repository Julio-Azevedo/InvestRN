export const CRITERIOS = {
  populacao: {
    direcao: "max",
    usarLog: true,
  },
  densidade_demografica: {
    direcao: "max",
    usarLog: true,
  },
  renda_mediana_per_capita: {
    direcao: "max",
    usarLog: false,
  },
  crescimento_populacional_pct: {
    direcao: "max",
    usarLog: false,
  },
  densidade_competitiva_projetada: {
    direcao: "min",
    usarLog: false,
  },
  saldo_emprego_por_mil_habitantes: {
    direcao: "max",
    usarLog: false,
  },
} as const;

export type Criterio = keyof typeof CRITERIOS;

export type Indicadores = Record<Criterio, number>;

export const ORDEM_CRITERIOS = Object.keys(CRITERIOS) as Criterio[];

export function normalizarIndicadores(base: Indicadores[]): Indicadores[] {
  if (base.length === 0) {
    throw new Error("A base de indicadores está vazia.");
  }

  const colunas = {} as Record<Criterio, number[]>;

  for (const criterio of ORDEM_CRITERIOS) {
    const { direcao, usarLog } = CRITERIOS[criterio];

    // Validar e transformar os indicadores
    const valores = base.map((municipio) => {
      const valor = municipio[criterio];

      if (!Number.isFinite(valor)) {
        throw new Error(`Valor inválido: ${criterio}`);
      }

      if (usarLog && valor <= 0) {
        throw new Error(`Logaritmo inválido: ${criterio}`);
      }

      return usarLog ? Math.log(valor) : valor;
    });

    const minimo = Math.min(...valores);
    const maximo = Math.max(...valores);

    // Aplicar a normalização Min-Max
    colunas[criterio] = valores.map((valor) => {
      // Critério sem variação
      if (maximo === minimo) {
        return 0.5;
      }

      const nota = (valor - minimo) / (maximo - minimo);

      // Inverter os critérios de minimização
      return direcao === "min" ? 1 - nota : nota;
    });
  }

  // Organizar as notas por município
  return base.map((_, i) => {
    const notas = {} as Indicadores;

    for (const criterio of ORDEM_CRITERIOS) {
      notas[criterio] = colunas[criterio][i]!;
    }

    return notas;
  });
}
