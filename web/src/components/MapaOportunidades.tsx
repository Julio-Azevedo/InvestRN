import { useEffect, useRef, useState } from 'react'
import * as L from 'leaflet'
import type { FeatureCollection, Geometry } from 'geojson'
import 'leaflet/dist/leaflet.css'
import type { gerarRanking } from '../decision/motorDecisao'

export type MunicipioRanking = ReturnType<typeof gerarRanking>['ranking'][number]
type Malha = FeatureCollection<Geometry, { codigo_ibge: string | number; municipio?: string }>
interface Props {
  ranking: MunicipioRanking[]
  visiveis: ReadonlySet<string>
  selecionado: string
  onSelecionar: (codigo: string) => void
}
const CORES = ['#e4f3e9','#b6dfc5','#72c497','#29976a','#07543a']
const numero = new Intl.NumberFormat('pt-BR', {maximumFractionDigits: 2})
export function corIAE(iae: number) { return CORES[Math.min(4, Math.max(0, Math.floor(iae / 20)))]! }
let cache: Promise<Malha> | undefined
function carregarMalha() {
  if (!cache) cache = fetch(`${import.meta.env.BASE_URL}data/municipios.geojson`).then(async resposta => {
    if (!resposta.ok) throw new Error(`Erro HTTP ${resposta.status}`)
    const dados = await resposta.json() as Malha
    if (dados.type !== 'FeatureCollection' || !Array.isArray(dados.features) || dados.features.length !== 167 || new Set(dados.features.map(f => String(f.properties.codigo_ibge))).size !== 167) throw new Error('Malha municipal inválida.')
    return dados
  }).catch(erro => { cache = undefined; throw erro })
  return cache
}

export default function MapaOportunidades({ranking,visiveis,selecionado,onSelecionar}: Props) {
  const elemento = useRef<HTMLDivElement>(null)
  const mapa = useRef<L.Map | null>(null)
  const camada = useRef<L.GeoJSON | null>(null)
  const selecionarRef = useRef(onSelecionar)
  const [malha,setMalha] = useState<Malha | null>(null)
  const [erro,setErro] = useState('')
  const [tentativa,setTentativa] = useState(0)
  useEffect(() => { selecionarRef.current = onSelecionar }, [onSelecionar])
  useEffect(() => {
    let ativo = true
    carregarMalha().then(d => { if (ativo) setMalha(d) }).catch(e => { if (ativo) setErro(e instanceof Error ? e.message : 'Falha ao carregar o mapa.') })
    return () => { ativo = false }
  }, [tentativa])
  useEffect(() => {
    if (!elemento.current || !malha) return
    const m = L.map(elemento.current, { scrollWheelZoom: false, zoomSnap: 0.25, minZoom: 5, maxZoom: 14 })
    mapa.current = m
    m.attributionControl.setPrefix(false)
    m.attributionControl.addAttribution('IBGE · Malha municipal 2025')
    const g = L.geoJSON(malha, {
      style: {color:'#ffffff',weight:1,fillColor:'#cbd5e1',fillOpacity:0.95},
      onEachFeature: (feature, layer) => {
        const codigo = String(feature.properties?.codigo_ibge)
        layer.on('click', () => selecionarRef.current(codigo))
      },
    }).addTo(m)
    camada.current = g
    const enquadrar = () => { m.invalidateSize(); if (g.getBounds().isValid()) m.fitBounds(g.getBounds(), {padding:[18,18],animate:false}) }
    enquadrar()
    const obs = new ResizeObserver(() => m.invalidateSize())
    obs.observe(elemento.current)
    return () => { obs.disconnect(); m.remove(); mapa.current=null; camada.current=null }
  }, [malha])
  useEffect(() => {
    const g = camada.current
    if (!g || !malha) return
    const porCodigo = new Map(ranking.map(r => [r.codigo_ibge,r]))
    g.eachLayer(layer => {
      const path = layer as L.Path & { feature?: Malha['features'][number] }
      const codigo = String(path.feature?.properties.codigo_ibge)
      const r = porCodigo.get(codigo)
      const visivel = visiveis.has(codigo)
      const ativo = visivel && codigo === selecionado
      path.setStyle({fillColor:r && visivel ? corIAE(r.iae) : '#cbd5e1', fillOpacity:visivel ? 0.96 : 0.52, color:ativo ? '#172b25' : '#ffffff', weight:ativo ? 3 : 1})
      if (!r) return
      const div = document.createElement('div')
      const titulo = document.createElement('strong'); titulo.textContent = r.municipio; div.append(titulo)
      const detalhe = document.createElement('div'); detalhe.textContent = visivel ? `IAE: ${numero.format(r.iae)} · ${r.posicao}º no RN` : 'Sem pontuação disponível'; div.append(detalhe)
      const concorrencia = document.createElement('div'); concorrencia.textContent = `${numero.format(r.estabelecimentos_ativos)} estabelecimentos cadastrados`; div.append(concorrencia)
      if (path.getTooltip()) path.setTooltipContent(div); else path.bindTooltip(div,{sticky:true})
      if (ativo) path.bringToFront()
    })
  }, [malha,ranking,visiveis,selecionado])
  return <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><h4 className="font-semibold">Mapa de oportunidades</h4><p className="mt-1 text-xs text-slate-500">Passe o mouse para ver o IAE. Clique em um município para explorar o comércio local.</p></div><button type="button" disabled={!malha} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium hover:bg-slate-50 disabled:opacity-50" onClick={() => { const bounds=camada.current?.getBounds(); if(bounds?.isValid()) mapa.current?.fitBounds(bounds,{padding:[18,18]}) }}>Centralizar mapa</button></div>
    {erro ? <div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">{erro} <button type="button" className="underline" onClick={() => {setErro('');setTentativa(v=>v+1)}}>Tentar novamente</button></div> : !malha ? <p role="status" className="py-6 text-sm text-slate-500">Carregando malha geográfica...</p> : null}
    <div ref={elemento} aria-label="Mapa dos municípios do RN por índice de atratividade. Use também o ranking para selecionar municípios." className="relative z-0 h-[420px] w-full rounded-lg bg-[#eef4f1] sm:h-[450px]" style={{display:malha?'block':'none',background:'#eef4f1'}} />
    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600"><span className="font-medium">IAE (0–100)</span>{CORES.map((cor,i)=><span key={cor} className="flex items-center gap-1.5"><span className="h-3 w-4 rounded-sm border border-slate-300" style={{background:cor}}/>{i*20}–{(i+1)*20}{i<4?'*':''}</span>)}</div>
    <p className="mt-2 text-xs text-slate-500">*Limite superior exclusivo, exceto na última faixa. As cores indicam a pontuação relativa do modelo, não a probabilidade de sucesso.</p>
  </article>
}
