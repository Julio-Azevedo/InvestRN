import { useEffect, useMemo, useState } from "react";
import type { FeatureCollection, Geometry } from "geojson";
import type { Segmento } from "../decision/segmentos";
import {
  analisarMapa,
  carregarMapaAberto,
  type BaseAberta,
} from "../decision/mapaAberto";
import MapaComercialAberto from "./MapaComercialAberto";

interface Props {
  municipio: { codigo_ibge: string; municipio: string };
  segmento: Segmento;
  visivel: boolean;
  onVoltar?: () => void;
  lista?: boolean;
  iniciarConcentracao?: boolean;
  sugestoes?: boolean;
}

type Malha = FeatureCollection<Geometry, { codigo_ibge: string | number }>;

let promessa: Promise<Malha> | undefined;

function carregarMalha() {
  if (!promessa) {
    promessa = fetch(`${import.meta.env.BASE_URL}data/municipios.geojson`)
      .then(async (r) => {
        if (!r.ok) throw Error("Malha indisponível");
        return (await r.json()) as Malha;
      })
      .catch((e) => {
        promessa = undefined;
        throw e;
      });
  }

  return promessa;
}

const vazio: BaseAberta["pontos"] = [];
const fmt = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

export default function ExploracaoComercial({
  municipio,
  segmento,
  visivel,
  onVoltar,
  lista = false,
  iniciarConcentracao = false,
  sugestoes = false,
}: Props) {
  const codigo = municipio.codigo_ibge;
  const [limite, setLimite] = useState<{
    codigo: string;
    geo: FeatureCollection<Geometry>;
  } | null>(null);
  const [estado, setEstado] = useState<{
    codigo: string;
    dados: BaseAberta | null;
    erro: string;
  }>({
    codigo: "",
    dados: null,
    erro: "",
  });
  const [erroLimite, setErroLimite] = useState("");
  const [tentativa, setTentativa] = useState(0);

  const [concentracao, setConcentracao] = useState(true);
  const [marcadores, setMarcadores] = useState(true);
  const [ruas, setRuas] = useState(true);
  const [destacar, setDestacar] = useState(true);
  const [busca, setBusca] = useState("");

  useEffect(() => {
    if (!visivel) return;

    let ativo = true;
    setErroLimite("");

    carregarMalha()
      .then((m) => {
        if (!ativo) return;
        const features = m.features.filter(
          (f) => String(f.properties.codigo_ibge) === codigo,
        );
        if (!features.length) throw Error("Limite indisponível");
        setLimite({ codigo, geo: { type: "FeatureCollection", features } });
      })
      .catch(() => {
        if (ativo)
          setErroLimite("Não foi possível carregar o limite municipal.");
      });

    carregarMapaAberto(codigo)
      .then((d) => {
        if (ativo) setEstado({ codigo, dados: d, erro: "" });
      })
      .catch(() => {
        if (ativo) {
          setEstado({
            codigo,
            dados: null,
            erro: "Falha ao carregar a base de locais.",
          });
        }
      });

    return () => {
      ativo = false;
    };
  }, [codigo, visivel, tentativa]);

  useEffect(() => {
    if (iniciarConcentracao) {
      setConcentracao(true);
      setDestacar(true);
    }
  }, [iniciarConcentracao]);

  const dados = estado.codigo === codigo ? estado.dados : null;
  const analise = useMemo(
    () => (dados ? analisarMapa(dados, segmento.id) : null),
    [dados, segmento.id],
  );
  const geo = limite?.codigo === codigo ? limite.geo : null;
  const pontos = analise?.pontos ?? vazio;

  const filtrados = useMemo(
    () =>
      pontos
        .filter((p) =>
          `${p.nome} ${p.endereco}`
            .toLocaleLowerCase("pt-BR")
            .includes(busca.toLocaleLowerCase("pt-BR")),
        )
        .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    [pontos, busca],
  );

  return (
    <article
      className={`${visivel ? "" : "hidden "}min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="font-semibold">
            {lista
              ? "Concorrentes identificados"
              : sugestoes
                ? "Áreas para investigar"
                : "Mapa comercial"}{" "}
            — {municipio.municipio}
          </h4>
          <p className="mt-1 text-xs text-slate-500">
            {segmento.nome} · Overture Maps / IBGE
          </p>
        </div>

        {onVoltar && (
          <button
            type="button"
            onClick={onVoltar}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium hover:bg-slate-50"
          >
            ← Voltar ao mapa do RN
          </button>
        )}
      </div>

      {estado.codigo !== codigo ? (
        <p className="my-2 text-sm text-slate-500">
          Carregando pontos comerciais…
        </p>
      ) : estado.erro ? (
        <p className="my-2 text-sm text-amber-800">
          {estado.erro}{" "}
          <button
            type="button"
            onClick={() => setTentativa((t) => t + 1)}
            className="underline"
          >
            Tentar novamente
          </button>
        </p>
      ) : !dados ? (
        <p className="my-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
          Base de pontos ainda não publicada neste município. Nenhuma ausência
          de concorrentes foi inferida.
        </p>
      ) : !lista ? (
        <div className="mb-3 rounded-lg bg-emerald-50 p-3 text-sm">
          <strong>{fmt.format(pontos.length)}</strong> locais encontrados na
          base aberta.{" "}
          <span className="text-xs text-slate-600">
            {dados.referencia}. Não equivale ao total de CNPJs.
          </span>
        </div>
      ) : null}

      {lista ? (
        <>
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar nome ou endereço"
            className="mb-3 w-full rounded-lg border border-slate-200 p-2 text-sm"
          />

          <div className="max-h-[550px] overflow-auto">
            <table className="w-full min-w-[550px] text-sm">
              <thead className="sticky top-0 bg-slate-50">
                <tr>
                  <th className="p-3 text-left">Nome comercial</th>
                  <th className="p-3 text-left">Endereço informado</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((p) => (
                  <tr key={p.id} className="border-b border-slate-100">
                    <td className="p-3 font-medium text-emerald-800">
                      {p.nome}
                    </td>
                    <td className="p-3">{p.endereco || "Não informado"}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {dados && !filtrados.length && (
              <p className="p-3 text-sm text-slate-500">
                Nenhum local correspondente na amostra.
              </p>
            )}
          </div>
        </>
      ) : (
        <>
          {sugestoes && (
            <>
              <p className="mb-3 text-sm text-slate-600">
                Triagem visual baseada no mapa: população da área + quantidade
                de estabelecimentos observados na amostra. Não usa percentuais
                de IAE.
              </p>

              <div className="mb-4 grid gap-3 md:grid-cols-3">
                {analise?.sugestoes.map((a, i) => (
                  <section
                    key={a.id}
                    className="rounded-lg border border-blue-200 p-3"
                  >
                    <p className="text-xs font-semibold text-blue-700">
                      ÁREA {i + 1} · INVESTIGAR
                    </p>
                    <h5 className="mt-2 font-semibold">{a.nome}</h5>
                    <p className="mt-2 text-sm">
                      {fmt.format(a.populacao!)} moradores (2022)
                    </p>
                    <p className="text-sm">
                      {a.total} locais observados no mapa
                    </p>
                  </section>
                ))}
              </div>

              {dados && !analise?.sugestoes.length && (
                <p className="mb-3 text-sm text-slate-500">
                  Sem pontos ou população suficiente para uma triagem.
                </p>
              )}
            </>
          )}

          <div className="mb-3 flex flex-wrap gap-4 text-xs text-slate-600">
            {[
              { nome: "Mapa de ruas", valor: ruas, set: setRuas },
              {
                nome: "Estabelecimentos",
                valor: marcadores,
                set: setMarcadores,
              },
              {
                nome: "Mapa de calor",
                valor: concentracao,
                set: setConcentracao,
              },
              { nome: "Áreas sugeridas", valor: destacar, set: setDestacar },
            ].map((t) => (
              <label key={t.nome} className="inline-flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={t.valor}
                  onChange={(e) => t.set(e.target.checked)}
                />
                {t.nome}
              </label>
            ))}
          </div>

          {erroLimite ? (
            <p className="text-sm text-amber-800">{erroLimite}</p>
          ) : geo && visivel ? (
            <MapaComercialAberto
              limite={geo}
              areas={analise?.malha ?? null}
              pontos={pontos}
              ruas={ruas}
              marcadores={marcadores}
              concentracao={concentracao}
              destacar={destacar}
            />
          ) : (
            <div className="h-[460px] rounded-lg bg-slate-50" />
          )}

          <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600">
            {[
              ["#12654c", "Local comercial"],
              ["#94a3b8", "Sem local observado"],
              ["#fde68a", "Menor concentração"],
              ["#f97316", "Intermediária"],
              ["#b91c1c", "Maior concentração"],
              ["#2563eb", "Área sugerida"],
            ].map(([cor, n]) => (
              <span key={n} className="inline-flex items-center gap-1">
                <i className="h-3 w-3 rounded-sm" style={{ background: cor }} />
                {n}
              </span>
            ))}
          </div>

          <p className="mt-2 text-xs text-slate-500">
            O calor usa os mesmos pontos exibidos, somando a proximidade dos
            locais em um raio de 300 m. As sugestões priorizam áreas urbanas com
            população mínima e menos estabelecimentos observados no próprio
            mapa.
            {analise?.semSetor
              ? ` ${analise.semSetor} ponto(s) não atribuídos a setor.`
              : ""}
          </p>
        </>
      )}

      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        Fonte:{" "}
        <a
          className="underline"
          href="https://overturemaps.org/"
          target="_blank"
          rel="noreferrer"
        >
          Overture Maps Foundation
        </a>{" "}
        —{" "}
        <a
          className="underline"
          href="https://docs.overturemaps.org/attribution/#places"
          target="_blank"
          rel="noreferrer"
        >
          fontes e licenças
        </a>
        ; IBGE, Censo 2022. Categorias comerciais aproximadas, não CNAEs
        oficiais. A confiança mínima de 65% não garante localização nem
        funcionamento atual. Registros explicitamente fechados excluídos;
        situação não informada permanece desconhecida. Dados consultados da
        cópia publicada, sem credenciais.
      </p>
    </article>
  );
}
