import type { FeatureCollection, Geometry } from "geojson";

export type LocalComercial = {
  id: string;
  nome: string;
  endereco: string;
  categoria: string;
  segmentos: string[];
  lat: number;
  lon: number;
  setor: string | null;
  situacao: string;
  confianca: number;
  fontes: string[];
};

export type Area = {
  id: string;
  nome: string;
  populacao: number | null;
  urbano: boolean;
};

export type BaseAberta = {
  codigo: string;
  referencia: string;
  pontos: LocalComercial[];
  areas: FeatureCollection<Geometry, Area>;
};

export type AreaMapa = Area & {
  total: number;
  cor: string;
  candidato: boolean;
};

const cache = new Map<string, Promise<BaseAberta | null>>();

function nomeAmigavelArea(nome: string, id: string) {
  const partes = nome
    .split("·")
    .map((p) => p.trim())
    .filter(Boolean);

  if (partes.length >= 2 && partes[1]) {
    return partes[1];
  }

  if (partes[0] && !/^setor\b/i.test(partes[0])) {
    return partes[0];
  }

  return `Região ${id.slice(-3)}`;
}

export function carregarMapaAberto(codigo: string) {
  if (!cache.has(codigo)) {
    cache.set(
      codigo,
      fetch(`${import.meta.env.BASE_URL}data/locais-abertos/${codigo}.json`)
        .then(async (r) => {
          if (r.status === 404) return null;
          if (!r.ok) throw Error(`HTTP ${r.status}`);
          const d = (await r.json()) as BaseAberta;
          if (
            d.codigo !== codigo ||
            !Array.isArray(d.pontos) ||
            !Array.isArray(d.areas?.features)
          ) {
            throw Error("Base de locais inválida");
          }
          return d;
        })
        .catch((e) => {
          cache.delete(codigo);
          throw e;
        }),
    );
  }

  return cache.get(codigo)!;
}

export function analisarMapa(d: BaseAberta, segmento: string) {
  const pontos = d.pontos.filter((p) => p.segmentos.includes(segmento));
  const cont = new Map<string, number>();

  for (const p of pontos) {
    if (p.setor) cont.set(p.setor, (cont.get(p.setor) ?? 0) + 1);
  }

  const areas = d.areas.features.map((f) => ({
    ...f.properties,
    nome: nomeAmigavelArea(f.properties.nome, f.properties.id),
    total: cont.get(f.properties.id) ?? 0,
  }));

  const max = Math.max(1, ...areas.map((a) => a.total));

  const sugestoes = (pontos.length ? areas : [])
    .filter((a) => a.urbano && a.populacao !== null && a.populacao >= 200)
    .map((a) => ({
      ...a,
      indice: a.populacao! / (1 + a.total),
    }))
    .sort((a, b) => b.indice - a.indice || a.id.localeCompare(b.id))
    .slice(0, 3);

  const ids = new Set(sugestoes.map((a) => a.id));

  const features = d.areas.features.map((f, i) => {
    const a = areas[i]!;

    const cor =
      a.total === 0
        ? "#94a3b8"
        : a.total === max
          ? "#b91c1c"
          : a.total / max <= 0.25
            ? "#fde68a"
            : a.total / max <= 0.5
              ? "#fbbf24"
              : "#f97316";

    return {
      ...f,
      properties: {
        ...a,
        cor,
        candidato: ids.has(a.id),
      },
    };
  });

  const malha: FeatureCollection<Geometry, AreaMapa> = {
    type: "FeatureCollection",
    features,
  };

  return {
    pontos,
    sugestoes,
    malha,
    semSetor: pontos.filter((p) => !p.setor).length,
  };
}
