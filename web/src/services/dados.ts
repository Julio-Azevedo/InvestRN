export interface Municipio {
  codigo_ibge: string;
  municipio: string;
  populacao: number;
  area_km2: number;
  densidade_demografica: number;
  renda_media_per_capita: number;
  renda_mediana_per_capita: number;
  crescimento_populacional_pct: number;
  pib_total: number;
  pib_per_capita: number;
  estoque_emprego_2026: number;
  saldo_emprego_12_meses: number;
  saldo_emprego_por_mil_habitantes: number;
}

export interface Atividade {
  cnae_principal: string;
  descricao_cnae: string;
}

export type Estabelecimentos = Record<string, Record<string, number>>;

export interface DadosInvestRN {
  municipios: Municipio[];
  atividades: Atividade[];
  estabelecimentos: Estabelecimentos;
}

// Carregar um arquivo JSON
async function carregarJSON<T>(url: string): Promise<T> {
  const resposta = await fetch(url);

  if (!resposta.ok) {
    throw new Error(`Erro ao carregar ${url}: ${resposta.status}`);
  }

  return (await resposta.json()) as T;
}

// Carregar as bases simultaneamente
async function buscarDados(baseUrl: string): Promise<DadosInvestRN> {
  const caminho = baseUrl.replace(/\/+$/, "") + "/data";

  const [municipios, atividades, estabelecimentos] = await Promise.all([
    carregarJSON<Municipio[]>(`${caminho}/municipios.json`),

    carregarJSON<Atividade[]>(`${caminho}/atividades.json`),

    carregarJSON<Estabelecimentos>(`${caminho}/estabelecimentos.json`),
  ]);

  // Validar as bases
  if (!Array.isArray(municipios) || municipios.length !== 167) {
    throw new Error("Base municipal inválida.");
  }

  if (!Array.isArray(atividades) || atividades.length !== 1092) {
    throw new Error("Catálogo de atividades inválido.");
  }

  const codigosMunicipais = new Set(municipios.map((m) => m.codigo_ibge));

  const codigosCNAE = new Set(atividades.map((a) => a.cnae_principal));

  if (
    codigosMunicipais.size !== municipios.length ||
    codigosCNAE.size !== atividades.length
  ) {
    throw new Error("Existem códigos duplicados.");
  }

  if (
    municipios.some((m) => !Number.isFinite(m.populacao) || m.populacao <= 0)
  ) {
    throw new Error("Existem populações inválidas.");
  }

  let total = 0;

  for (const [cnae, grupo] of Object.entries(estabelecimentos)) {
    if (!codigosCNAE.has(cnae)) {
      throw new Error(`CNAE desconhecido: ${cnae}`);
    }

    for (const [codigo, quantidade] of Object.entries(grupo)) {
      if (!codigosMunicipais.has(codigo)) {
        throw new Error(`Município desconhecido: ${codigo}`);
      }

      if (!Number.isInteger(quantidade) || quantidade <= 0) {
        throw new Error("Quantidade de estabelecimentos inválida.");
      }

      total += quantidade;
    }
  }

  if (total !== 289863) {
    throw new Error("Divergência no total de estabelecimentos.");
  }

  return {
    municipios,
    atividades,
    estabelecimentos,
  };
}

// Armazenar os dados em memória
const cache = new Map<string, Promise<DadosInvestRN>>();

export function carregarDados(
  baseUrl: string = import.meta.env.BASE_URL,
): Promise<DadosInvestRN> {
  const existente = cache.get(baseUrl);

  if (existente) {
    return existente;
  }

  const dados = buscarDados(baseUrl).catch((erro) => {
    cache.delete(baseUrl);
    throw erro;
  });

  cache.set(baseUrl, dados);

  return dados;
}
