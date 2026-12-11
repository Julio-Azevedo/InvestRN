import { useEffect, useState } from "react";
import Sidebar, { PAGINAS } from "./components/Sidebar";
import type { Pagina } from "./components/Sidebar";
import VisaoGeral from "./pages/VisaoGeral";
import Oportunidades from "./pages/Oportunidades";
import PerfilMunicipal from "./pages/PerfilMunicipal";
import Sobre from "./pages/Sobre";
import { carregarDados } from "./services/dados";
import type { Municipio } from "./services/dados";
import { preferenciasIniciais } from "./decision/preferencias";

function App() {
  const [paginaAtual, setPaginaAtual] = useState<Pagina>("visao-geral");
  const [municipios, setMunicipios] = useState<Municipio[]>([]);
  const [municipioSelecionado, setMunicipioSelecionado] = useState("");
  const [erroMunicipios, setErroMunicipios] = useState(false);
  const [preferencias, setPreferencias] =
    useState<number[]>(preferenciasIniciais);
  const [municipioPerfil, setMunicipioPerfil] = useState("");
  const [segmentoId, setSegmentoId] = useState("academias");
  useEffect(() => {
    let ativo = true;
    carregarDados()
      .then((dados) => {
        if (ativo)
          setMunicipios(
            [...dados.municipios].sort((a, b) =>
              a.municipio.localeCompare(b.municipio, "pt-BR"),
            ),
          );
      })
      .catch(() => {
        if (ativo) setErroMunicipios(true);
      });
    return () => {
      ativo = false;
    };
  }, []);
  const pagina = PAGINAS.find((item) => item.id === paginaAtual)!;
  const navegar = (destino: Pagina) => {
    setPaginaAtual(destino);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  return (
    <div className="flex min-h-screen flex-col bg-[#F4F6F8] lg:flex-row">
      <Sidebar paginaAtual={paginaAtual} onNavegar={navegar} />
      <div className="min-w-0 flex-1">
        <header className="flex min-h-16 flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4 lg:px-8">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-slate-500">InvestRN</span>
            <span className="text-slate-300">/</span>
            <span className="font-medium text-slate-800">{pagina.titulo}</span>
          </div>
          <div className="flex items-center gap-3">
            <label
              htmlFor="seletor-municipio"
              className="hidden text-xs font-medium text-slate-500 md:block"
            >
              Seu município
            </label>
            <select
              id="seletor-municipio"
              aria-label="Selecione seu município"
              value={municipioSelecionado}
              onChange={(e) => setMunicipioSelecionado(e.target.value)}
              disabled={municipios.length === 0}
              className="w-52 max-w-full cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none hover:border-emerald-500 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="">
                {erroMunicipios
                  ? "Erro ao carregar municípios"
                  : municipios.length === 0
                    ? "Carregando municípios..."
                    : "Informe sua cidade"}
              </option>
              {municipios.map((m) => (
                <option key={m.codigo_ibge} value={m.codigo_ibge}>
                  {m.municipio}
                </option>
              ))}
            </select>
          </div>
        </header>
        <main className="p-6 lg:p-8">
          <div className="mb-8">
            <h2 className="text-3xl font-bold tracking-tight text-slate-800">
              {pagina.titulo}
            </h2>
            <p className="mt-2 text-sm text-slate-500">{pagina.descricao}</p>
          </div>
          {paginaAtual === "visao-geral" && (
            <VisaoGeral municipioSelecionado={municipioSelecionado} />
          )}
          {paginaAtual === "oportunidades" && (
            <Oportunidades
              preferencias={preferencias}
              segmentoId={segmentoId}
              onSegmento={setSegmentoId}
              onAplicarPreferencias={setPreferencias}
              municipioReferencia={municipioSelecionado}
              onVerPerfil={(codigo) => { setMunicipioPerfil(codigo); navegar("perfil-municipal"); }}
            />
          )}
          {paginaAtual === "perfil-municipal" && (
            <PerfilMunicipal
              key={municipioPerfil || municipioSelecionado}
              municipioReferencia={municipioPerfil || municipioSelecionado}
              segmentoId={segmentoId}
              onSegmento={setSegmentoId}
              onAnalisarSegmento={(id) => {
                setSegmentoId(id);
                navegar("oportunidades");
              }}
            />
          )}
          {paginaAtual === "metodologia" && <Sobre />}
        </main>
      </div>
    </div>
  );
}
export default App;
