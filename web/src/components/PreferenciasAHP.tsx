import { useState } from 'react'
import { ORDEM_CRITERIOS } from '../decision/normalizacao'
import { NOMES, GRUPOS, calcularPreferencias, preferenciasIniciais } from '../decision/preferencias'

interface Props { preferencias:number[]; onAplicar:(preferencias:number[])=>void }
const pct=(n:number)=>n.toLocaleString('pt-BR',{style:'percent',minimumFractionDigits:2,maximumFractionDigits:2})
const intensidades=['','moderadamente mais importante','fortemente mais importante','muito mais importante','extremamente mais importante']
function descricao(a:string,b:string,v:number) {
  if(v===0) return 'Os dois têm a mesma importância.'
  return `${v<0?a:b} é ${intensidades[Math.abs(v)]} que ${v<0?b:a}.`
}
export default function PreferenciasAHP({preferencias,onAplicar}:Props) {
  const [rascunho,setRascunho]=useState(()=>[...preferencias])
  const resultado=calcularPreferencias(rascunho)
  const alterado=rascunho.some((v,i)=>v!==preferencias[i])
  return <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold">O que é mais importante para seu negócio?</h3><p className="mt-1 text-sm text-slate-500">Deslize em direção à opção que considera mais importante. O centro significa igualdade.</p></div><button type="button" className="rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50" onClick={()=>setRascunho(preferenciasIniciais())}>Restaurar equilíbrio</button></div>
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div className="space-y-4">{GRUPOS.map((g,i)=><div key={g.titulo} className="rounded-lg border border-slate-200 p-4"><h4 className="text-sm font-semibold text-slate-800">{i+1}. {g.titulo}</h4><div className="divide-y divide-slate-100">{g.pares.map((par,j)=>{const k=(i===0?0:i===1?1:4)+j;const a=par[0]!,b=par[1]!,v=rascunho[k]!;const frase=descricao(a,b,v);return <div key={k} className="py-4"><div className="flex justify-between gap-3 text-xs font-medium text-slate-700"><label htmlFor={`ahp-${k}`} className="max-w-[46%]">{a}</label><span className="max-w-[46%] text-right">{b}</span></div><input id={`ahp-${k}`} aria-label={`${a} versus ${b}`} aria-valuetext={frase} type="range" min={-4} max={4} step={1} value={v} onChange={e=>setRascunho(atual=>atual.map((x,idx)=>idx===k?Number(e.target.value):x))} className="mt-3 w-full cursor-pointer accent-[#167D59]"/><div className="flex justify-between text-[10px] text-slate-500"><span>Mais importante</span><span>Igual</span><span>Mais importante</span></div><p className="mt-2 rounded-md bg-slate-50 p-2 text-center text-xs font-medium text-[#102C28]">{frase}</p></div>})}</div></div>)}</div>
      <div className="rounded-lg border border-slate-200 p-4 xl:sticky xl:top-4"><h4 className="font-semibold">Pesos calculados pelo AHP</h4><p className="mt-1 mb-4 text-xs text-slate-500">Os seis critérios continuam participando do índice.</p>{ORDEM_CRITERIOS.map(c=><div key={c} className="mb-4"><div className="flex justify-between gap-2 text-sm"><span>{NOMES[c]}</span><strong>{pct(resultado.pesos[c])}</strong></div><div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-[#167D59]" style={{width:`${resultado.pesos[c]*100}%`}}/></div></div>)}<div className={`rounded-lg p-3 text-sm ${resultado.consistente?'bg-emerald-50 text-emerald-800':'bg-red-50 text-red-800'}`}><strong>{resultado.consistente?'Preferências consistentes':'Revise suas preferências'}</strong><p className="mt-1">Consistência — mercado: {pct(resultado.crMercado)}; ambiente: {pct(resultado.crAmbiente)}.</p><p className="mt-1 text-xs">{resultado.consistente?'Cada grupo está dentro do limite de 10%.':'Há comparações contraditórias. Ajuste os controles até que os dois grupos estejam dentro de 10%.'}</p></div><button type="button" disabled={!resultado.consistente||!alterado} onClick={()=>onAplicar([...rascunho])} className="mt-4 w-full rounded-lg bg-[#167D59] px-4 py-3 text-sm font-semibold text-white hover:bg-[#102C28] disabled:cursor-not-allowed disabled:opacity-50">Aplicar preferências</button><p role="status" className="mt-2 text-xs text-slate-500">{alterado?'Alterações ainda não aplicadas.':'Preferências atuais aplicadas.'}</p></div>
    </div>
    <p className="text-xs text-slate-500">AHP hierárquico: sete julgamentos em três matrizes. Os pesos locais são multiplicados pelos pesos dos grupos. As intensidades internas são 1, 3, 5, 7 e 9 e seus recíprocos.</p>
  </section>
}
