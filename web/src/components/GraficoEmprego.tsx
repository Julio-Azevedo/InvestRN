import { useEffect, useMemo, useRef, useState } from 'react'
import * as echarts from 'echarts/core'
import { LineChart } from 'echarts/charts'
import type { LineSeriesOption } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import type { GridComponentOption, TooltipComponentOption } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([LineChart, GridComponent, TooltipComponent, CanvasRenderer])
type Opcao = echarts.ComposeOption<LineSeriesOption | GridComponentOption | TooltipComponentOption>
type Serie = (number | null)[]
type Base = { meses: string[]; municipios: Record<string, Serie>; rn: Serie }
interface GraficoEmpregoProps { local: string; estoque2025: number; estoque2026: number }
let promessa: Promise<Base> | undefined
function carregar() {
  if (!promessa) promessa = fetch(`${import.meta.env.BASE_URL}data/emprego-mensal.json`)
    .then(async r => { if (!r.ok) throw Error('Histórico indisponível'); return await r.json() as Base })
    .then(d => { if (!Array.isArray(d.meses) || !d.meses.length || !d.municipios || d.rn.length !== d.meses.length) throw Error('Histórico inválido'); return d })
    .catch(e => { promessa = undefined; throw e })
  return promessa
}
const numero = new Intl.NumberFormat('pt-BR')
const saldoFmt = new Intl.NumberFormat('pt-BR', {signDisplay:'exceptZero'})
const pct = new Intl.NumberFormat('pt-BR', {style:'percent',minimumFractionDigits:2,maximumFractionDigits:2,signDisplay:'exceptZero'})
const nomes = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
function rotulo(m:string) {return `${nomes[Number(m.slice(5,7))-1]}/${m.slice(0,4)}`}
const periodos = [{id:3,nome:'3 meses'},{id:6,nome:'6 meses'},{id:12,nome:'12 meses'},{id:24,nome:'24 meses'},{id:0,nome:'Todo o histórico'}]
const painel='flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5'

export default function GraficoEmprego({local,estoque2025,estoque2026}:GraficoEmpregoProps) {
  const [base,setBase]=useState<Base|null>(null)
  const [erro,setErro]=useState(false)
  const [periodo,setPeriodo]=useState(12)
  const ref=useRef<HTMLDivElement>(null)
  useEffect(()=>{let ativo=true;carregar().then(d=>{if(ativo)setBase(d)}).catch(()=>{if(ativo)setErro(true)});return()=>{ativo=false}},[])
  const historico = useMemo(()=>{
    const valores=local==='Rio Grande do Norte'?base?.rn:base?.municipios[local]
    return base&&valores&&valores.length===base.meses.length?{meses:base.meses,valores}:null
  },[base,local])
  const serie=useMemo(()=>{
    if (!historico) return {meses:['2025-10','2026-10'],valores:[estoque2025,estoque2026] as Serie}
    // N meses de variação exigem N+1 observações (incluindo o mês-base).
    const inicio=periodo===0?0:Math.max(0,historico.meses.length-periodo-1)
    return {meses:historico.meses.slice(inicio),valores:historico.valores.slice(inicio)}
  },[historico,periodo,estoque2025,estoque2026])
  const inicial=serie.valores[0]??null, atual=serie.valores[serie.valores.length-1]??null
  const saldo=inicial!==null&&atual!==null?atual-inicial:null
  const variacao=saldo!==null&&inicial!==null&&inicial>0?saldo/inicial:null
  const cor=saldo===null||saldo===0?'text-slate-600':saldo>0?'text-emerald-700':'text-red-600'
  const lacunas=serie.valores.some(v=>v===null)
  const intervalo=`${rotulo(serie.meses[0]!)} a ${rotulo(serie.meses[serie.meses.length-1]!)}`
  useEffect(()=>{
    if(!ref.current)return
    const el=ref.current
    const grafico=echarts.init(el)
    const opcao:Opcao={
      animationDuration:250,
      textStyle:{fontFamily:'Inter, system-ui, sans-serif'},
      grid:{top:28,left:66,right:25,bottom:48},
      tooltip:{trigger:'axis',confine:true,renderMode:'richText',valueFormatter:v=>typeof v==='number'?numero.format(v):'Não disponível'},
      xAxis:{type:'category',data:serie.meses.map(rotulo),boundaryGap:false,axisLabel:{color:'#64748b',fontSize:10,hideOverlap:true},axisLine:{lineStyle:{color:'#cbd5e1'}}},
      yAxis:{type:'value',scale:true,minInterval:1,axisLabel:{color:'#64748b',fontSize:10,formatter:v=>numero.format(Number(v))},splitLine:{lineStyle:{color:'#e2e8f0',type:'dashed'}}},
      series:[{name:'Empregos formais',type:'line',data:serie.valores.map(v=>v===null?'-':v),connectNulls:false,symbol:'circle',symbolSize:6,showSymbol:serie.meses.length<=25,lineStyle:{color:'#167D59',width:2.5},itemStyle:{color:'#167D59'}}]
    }
    grafico.setOption(opcao)
    const obs=new ResizeObserver(()=>grafico.resize());obs.observe(el)
    return()=>{obs.disconnect();grafico.dispose()}
  },[serie])
  return <article className={painel}>
    <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
      <div><h4 className="text-base font-semibold text-slate-800">Mercado de trabalho formal</h4><p className="mt-1 text-xs text-slate-500">Evolução dos empregos formais em {local}</p></div>
      <label className="text-xs text-slate-600">Período<select aria-label="Período do mercado de trabalho" disabled={!historico} value={historico?periodo:12} onChange={e=>setPeriodo(Number(e.target.value))} className="ml-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm disabled:opacity-60">{periodos.map(p=><option key={p.id} value={p.id}>{p.nome}</option>)}</select></label>
    </div>
    <div className="mb-3 grid grid-cols-3 gap-3 rounded-lg bg-slate-50 p-3">
      <div className="min-w-0"><p className="text-xs text-slate-500">Empregos formais atuais</p><p className="mt-1 text-lg font-bold tabular-nums text-slate-800">{atual===null?'N/D':numero.format(atual)}</p></div>
      <div className="min-w-0"><p className="text-xs text-slate-500">Saldo de empregos no período</p><p className={`mt-1 text-lg font-bold tabular-nums ${cor}`}>{saldo===null?'N/D':saldoFmt.format(saldo)}</p></div>
      <div className="min-w-0"><p className="text-xs text-slate-500">Variação no período</p><p className={`mt-1 text-lg font-bold tabular-nums ${variacao===null?'text-slate-600':cor}`}>{variacao===null?'N/D':pct.format(variacao)}</p></div>
    </div>
    <p className="mb-1 text-xs text-slate-500">{intervalo} · {historico?'inclui o mês-base da comparação':'comparação anual original'}</p>
    <div ref={ref} role="img" aria-label={`Evolução dos vínculos formais em ${local}: ${serie.meses.map((m,i)=>`${rotulo(m)}: ${serie.valores[i]??'indisponível'}`).join('; ')}`} className="h-[260px] w-full min-w-0"/>
    {!historico&&<p className="mb-2 text-xs text-slate-500">{erro||base?'Histórico mensal indisponível. Exibindo a comparação anual original.':'Carregando histórico mensal…'}</p>}
    {lacunas&&<p className="mb-2 text-xs text-slate-500">Os espaços na linha representam meses sem valor numérico na fonte. Nenhum dado foi estimado.</p>}
    <p className="mt-auto border-t border-slate-100 pt-3 text-xs text-slate-500">Fonte: Novo CAGED · edição de outubro/2026{historico?` · ${local==='Rio Grande do Norte'?'Tabela 7.1':'Tabela 8.1'} (série com ajustes).`:' · outubro/2025 e outubro/2026.'}</p>
  </article>
}
