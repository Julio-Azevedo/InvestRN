import { useEffect, useMemo, useState } from 'react'
import { carregarDados } from '../services/dados'
import type { DadosInvestRN } from '../services/dados'
import { gerarRanking } from '../decision/motorDecisao'
import { ORDEM_CRITERIOS } from '../decision/normalizacao'
import { NOMES, calcularPreferencias } from '../decision/preferencias'
import { SEGMENTOS, CATEGORIAS, dadosDoSegmento } from '../decision/segmentos'
import MapaOportunidades, { corIAE } from '../components/MapaOportunidades'
import PreferenciasAHP from '../components/PreferenciasAHP'
import type { MunicipioRanking } from '../components/MapaOportunidades'

interface Props {
  preferencias: number[]
  segmentoId: string
  onSegmento: (id: string) => void
  onAplicarPreferencias: (preferencias: number[]) => void
  municipioReferencia: string
}
const nf = new Intl.NumberFormat('pt-BR')
const decimal = new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})
const moeda = new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'})
const campo = 'mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100'
const botao = 'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50'
const tamanhoPagina = 12

function exportarCSV(ranking: MunicipioRanking[], segmentoId: string) {
  const linhas = ['Posicao estadual;Codigo IBGE;Municipio;IAE;Populacao;Renda mediana;Estabelecimentos ativos;DCP por 10 mil habitantes', ...ranking.map(r => [r.posicao,r.codigo_ibge,`"${r.municipio.replace(/"/g,'""')}"`,decimal.format(r.iae),r.populacao,decimal.format(r.renda_mediana_per_capita),r.estabelecimentos_ativos,decimal.format(r.densidade_competitiva_projetada)].join(';'))]
  const url=URL.createObjectURL(new Blob(['\uFEFF'+linhas.join('\r\n')],{type:'text/csv;charset=utf-8;'}))
  const link=document.createElement('a'); link.href=url; link.download=`investrn-ranking-${segmentoId}.csv`; document.body.append(link); link.click(); link.remove(); setTimeout(()=>URL.revokeObjectURL(url),1000)
}

function Detalhe({municipio}: {municipio: MunicipioRanking | undefined}) {
  if (!municipio) return <article className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">Nenhum município disponível.</article>
  const indicadores = [
    ['População residente',nf.format(municipio.populacao)],['Renda mediana',moeda.format(municipio.renda_mediana_per_capita)],['Estabelecimentos do segmento',nf.format(municipio.estabelecimentos_ativos)],['DCP por 10 mil hab.',decimal.format(municipio.densidade_competitiva_projetada)],['Habitantes por estabelecimento projetado',nf.format(Math.round(municipio.habitantes_por_estabelecimento_projetado))],['Densidade demográfica',`${decimal.format(municipio.densidade_demografica)} hab./km²`],['Crescimento populacional',`${decimal.format(municipio.crescimento_populacional_pct)}%`],['Saldo de empregos por mil hab.',decimal.format(municipio.saldo_emprego_por_mil_habitantes)],
  ]
  return <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Município em destaque</p>
    <div className="mt-2 flex items-center justify-between gap-3"><h4 className="text-xl font-bold">{municipio.municipio}</h4><span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-800">{municipio.posicao}º no RN</span></div>
    <div className="mt-3 rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Índice de Atratividade Empresarial</p><p className="mt-1 text-3xl font-bold text-[#102C28]">{decimal.format(municipio.iae)} <span className="text-sm font-normal text-slate-500">/ 100</span></p></div>
    <dl className="mt-3 divide-y divide-slate-100 text-sm">{indicadores.map(([n,v])=><div key={n} className="flex justify-between gap-3 py-2"><dt className="text-slate-600">{n}</dt><dd className="shrink-0 text-right font-medium">{v}</dd></div>)}</dl>
    <h5 className="mt-5 text-sm font-semibold">Contribuição para o IAE</h5><p className="mb-3 mt-1 text-xs text-slate-500">Pontos obtidos em cada critério; a soma forma o índice.</p>
    {ORDEM_CRITERIOS.map(c=><div key={c} className="mb-2"><div className="flex justify-between gap-2 text-xs"><span>{NOMES[c]}</span><span>{decimal.format(municipio.contribuicoes[c])}</span></div><div className="mt-1 h-1.5 rounded-full bg-slate-100"><div className="h-1.5 rounded-full bg-[#167D59]" style={{width:`${municipio.contribuicoes[c]}%`}}/></div></div>)}
  </article>
}

export default function Oportunidades({preferencias,segmentoId,onSegmento,onAplicarPreferencias,municipioReferencia}: Props) {
  const [dados,setDados] = useState<DadosInvestRN|null>(null)
  const [mostrarPreferencias,setMostrarPreferencias] = useState(false)
  const [erro,setErro] = useState('')
  const [tentativa,setTentativa] = useState(0)
  const [selecionado,setSelecionado] = useState('')
  const [pagina,setPagina] = useState(0)
  useEffect(()=>{let ativo=true; carregarDados().then(d=>{if(ativo)setDados(d)}).catch(e=>{if(ativo)setErro(e instanceof Error?e.message:'Falha no carregamento.')}); return ()=>{ativo=false}},[tentativa])
  const segmento = SEGMENTOS.find(s=>s.id===segmentoId) ?? SEGMENTOS[0]!
  const prioridades = useMemo(()=>calcularPreferencias(preferencias),[preferencias])
  const analise = useMemo(()=>{
    if (!dados) return {resultado:null,erro:''}
    try {
      if(!prioridades.consistente) throw new Error('Revise a consistência das preferências AHP.')
      return {resultado:gerarRanking(dadosDoSegmento(dados,segmento),segmento.id,prioridades.matriz),erro:''}
    } catch(e) {return {resultado:null,erro:e instanceof Error?e.message:'Falha ao calcular ranking.'}}
  },[dados,segmento,prioridades])
  const ranking = analise.resultado?.ranking
  const filtrados = useMemo(()=>ranking??[],[ranking])
  const visiveis=useMemo(()=>new Set(filtrados.map(m=>m.codigo_ibge)),[filtrados])
  const atual=filtrados.find(m=>m.codigo_ibge===selecionado)??filtrados[0]
  const totalPaginas=Math.max(1,Math.ceil(filtrados.length/tamanhoPagina))
  const paginaAtual=Math.min(pagina,totalPaginas-1)
  const ref=ranking?.find(m=>m.codigo_ibge===municipioReferencia)
  const selecionar=(codigo:string)=>{if(visiveis.has(codigo)){setSelecionado(codigo);setPagina(Math.floor(filtrados.findIndex(m=>m.codigo_ibge===codigo)/tamanhoPagina))}}
  if(erro)return <div role="alert" className="rounded-xl bg-red-50 p-5 text-red-800">{erro} <button className="underline" onClick={()=>{setErro('');setTentativa(v=>v+1)}}>Tentar novamente</button></div>
  if(!dados)return <div role="status" className="rounded-xl bg-white p-6 text-sm text-slate-500">Carregando dados do InvestRN...</div>
  const resultado=analise.resultado
  return <div className="space-y-5">
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold">Configurar análise</h3><p className="mt-1 text-xs text-slate-500">Escolha o ramo e o tipo de negócio para avaliar os 167 municípios.</p></div><button type="button" className="rounded-lg bg-[#167D59] px-4 py-2 text-sm font-semibold text-white hover:bg-[#102C28]" aria-expanded={mostrarPreferencias} onClick={()=>setMostrarPreferencias(v=>!v)}>{mostrarPreferencias?'Fechar configuração AHP':'Configurar prioridades AHP'}</button></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-medium text-slate-600">Ramo de atuação<select className={campo} value={segmento.categoria} onChange={e=>{const novo=SEGMENTOS.find(s=>s.categoria===e.target.value);if(novo){onSegmento(novo.id);setPagina(0);setSelecionado('')}}}>{CATEGORIAS.map(c=><option key={c} value={c}>{c}</option>)}</select></label>
        <label className="text-xs font-medium text-slate-600">Tipo de negócio<select className={campo} value={segmento.id} onChange={e=>{onSegmento(e.target.value);setPagina(0);setSelecionado('')}}>{SEGMENTOS.filter(s=>s.categoria===segmento.categoria).map(s=><option key={s.id} value={s.id}>{s.nome}</option>)}</select></label>
      </div>
      <details className="mt-3 text-xs text-slate-500"><summary className="cursor-pointer font-medium text-emerald-800">Atividades CNAE consideradas ({segmento.cnaes.length})</summary><ul className="mt-2 space-y-1">{segmento.cnaes.map(c=><li key={c}>{c} — {dados.atividades.find(a=>a.cnae_principal===c)?.descricao_cnae??'Não encontrado'}</li>)}</ul><p className="mt-2">A contagem soma os estabelecimentos por CNAE principal. É uma aproximação da concorrência, não uma contagem de todos os negócios que podem competir entre si.</p></details>
      {resultado&&<div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600"><span className="font-semibold text-emerald-800">Maior CR entre grupos: {decimal.format(prioridades.cr*100)}% · consistente</span>{ORDEM_CRITERIOS.map(c=><span key={c}>{NOMES[c]}: <strong>{decimal.format(resultado.pesos[c]*100)}%</strong></span>)}</div>}
    </section>
    {mostrarPreferencias&&<PreferenciasAHP preferencias={preferencias} onAplicar={nova=>{onAplicarPreferencias(nova);setMostrarPreferencias(false);setPagina(0);setSelecionado('')}}/>}
    {analise.erro&&<p role="alert" className="rounded-lg bg-red-50 p-4 text-red-800">{analise.erro}</p>}
    {!resultado||!ranking?<section className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">Escolha um segmento para iniciar a análise.</section>:<>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[{n:'Municípios avaliados',v:`${filtrados.length} / ${ranking.length}`},{n:'Maior atratividade',v:filtrados[0]?.municipio??'—'},{n:'Maior IAE',v:filtrados[0]?decimal.format(filtrados[0].iae):'—'},{n:'Seu município no ranking',v:ref?`${ref.posicao}º · ${decimal.format(ref.iae)}`:'Não selecionado'}].map(k=><article key={k.n} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs text-slate-500">{k.n}</p><p className="mt-2 break-words text-xl font-bold text-[#102C28]">{k.v}</p></article>)}
      </section>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <MapaOportunidades ranking={ranking} visiveis={visiveis} selecionado={atual?.codigo_ibge??''} onSelecionar={selecionar}/>
        <Detalhe municipio={atual}/>
      </div>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-semibold">Ranking de oportunidades</h3><p className="mt-1 text-xs text-slate-500">{resultado.atividade} · {filtrados.length} municípios avaliados</p></div><button type="button" className={botao} disabled={!filtrados.length} onClick={()=>exportarCSV(filtrados,segmento.id)}>Exportar CSV</button></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-600"><tr>{['Posição no RN','Município','IAE','População','Renda mediana','Estabelecimentos','DCP / 10 mil'].map(n=><th key={n} scope="col" className="px-3 py-3 font-medium">{n}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{filtrados.slice(paginaAtual*tamanhoPagina,(paginaAtual+1)*tamanhoPagina).map(m=><tr key={m.codigo_ibge} className={atual?.codigo_ibge===m.codigo_ibge?'bg-emerald-50':'hover:bg-slate-50'}><td className="px-3 py-3 tabular-nums">{m.posicao}º</td><td className="px-3 py-3"><button type="button" className="font-medium text-emerald-800 underline-offset-2 hover:underline" onClick={()=>selecionar(m.codigo_ibge)}>{m.municipio}</button></td><td className="px-3 py-3"><span className="inline-flex items-center gap-2 font-semibold"><span className="h-3 w-3 rounded-sm border border-slate-200" style={{background:corIAE(m.iae)}}/>{decimal.format(m.iae)}</span></td><td className="px-3 py-3">{nf.format(m.populacao)}</td><td className="px-3 py-3">{moeda.format(m.renda_mediana_per_capita)}</td><td className="px-3 py-3">{nf.format(m.estabelecimentos_ativos)}</td><td className="px-3 py-3">{decimal.format(m.densidade_competitiva_projetada)}</td></tr>)}</tbody></table></div>
        {!filtrados.length&&<p className="py-8 text-center text-sm text-slate-500">Nenhum município encontrado.</p>}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500"><span>Página {paginaAtual+1} de {totalPaginas}</span><div className="flex gap-2"><button type="button" className={botao} disabled={paginaAtual===0} onClick={()=>setPagina(paginaAtual-1)}>Anterior</button><button type="button" className={botao} disabled={paginaAtual>=totalPaginas-1} onClick={()=>setPagina(paginaAtual+1)}>Próxima</button></div></div>
      </section>
    </>}
    <p className="text-xs leading-relaxed text-slate-500">Fontes: IBGE (população 2026, área 2025, renda 2022, crescimento 2024–2026), Receita Federal (CNPJ, outubro/2026) e Novo CAGED (outubro/2025–outubro/2026). AHP hierárquico para pesos e soma ponderada dos indicadores normalizados. DCP = (estabelecimentos ativos dos CNAEs principais do segmento + 1) / população × 10.000. O índice é uma medida comparativa, não uma previsão de lucro ou garantia de demanda.</p>
  </div>
}
