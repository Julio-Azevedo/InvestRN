const RI: Record<number, number> = {
  1: 0.0,
  2: 0.0,
  3: 0.58,
  4: 0.9,
  5: 1.12,
  6: 1.24,
  7: 1.32,
  8: 1.41,
  9: 1.45,
  10: 1.49,
};

export interface ResultadoAHP {
  pesos: number[];
  matrizNormalizada: number[][];
  lambdaMax: number;
  ci: number;
  cr: number;
  consistente: boolean;
}

export function calcularAHP(matriz: number[][]): ResultadoAHP {
  const n = matriz.length;

  // Validar as dimensões da matriz
  if (n < 1 || n > 10) {
    throw new Error("Quantidade de critérios não suportada.");
  }

  if (matriz.some((linha) => linha.length !== n)) {
    throw new Error("A matriz deve ser quadrada.");
  }

  // Validar os julgamentos
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const valor = matriz[i][j];

      if (!Number.isFinite(valor) || valor <= 0) {
        throw new Error("A matriz deve conter valores positivos e finitos.");
      }

      if (i === j && Math.abs(valor - 1) > 1e-5) {
        throw new Error("A diagonal principal deve ser igual a 1.");
      }

      if (Math.abs(valor * matriz[j][i] - 1) > 1e-5) {
        throw new Error("A matriz deve ser recíproca.");
      }
    }
  }

  // Calcular a soma de cada coluna
  const somasColunas = Array.from({ length: n }, (_, j) =>
    matriz.reduce((soma, linha) => soma + linha[j], 0),
  );

  // Normalizar a matriz
  const matrizNormalizada = matriz.map((linha) =>
    linha.map((valor, j) => valor / somasColunas[j]),
  );

  // Calcular o vetor de prioridades
  const pesos = matrizNormalizada.map(
    (linha) => linha.reduce((soma, valor) => soma + valor, 0) / n,
  );

  // Calcular o vetor ponderado
  const vetorPonderado = matriz.map((linha) =>
    linha.reduce((soma, valor, j) => soma + valor * pesos[j], 0),
  );

  // Estimar lambda máximo
  const lambdaMax =
    vetorPonderado.reduce((soma, valor, i) => soma + valor / pesos[i], 0) / n;

  // Calcular o índice de consistência
  const ci = n > 1 ? Math.max(0, (lambdaMax - n) / (n - 1)) : 0;

  // Calcular a razão de consistência
  const cr = n > 2 ? ci / RI[n] : 0;

  return {
    pesos,
    matrizNormalizada,
    lambdaMax,
    ci,
    cr,
    consistente: cr <= 0.1,
  };
}
