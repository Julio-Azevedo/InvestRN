import { useEffect, useMemo, useState } from 'react'
import { carregarDados } from '../services/dados'
import type { DadosInvestRN } from '../services/dados'
import { calcularPerfil } from '../decision/perfil'
import { CATEGORIAS } from '../decision/segmentos'

interface Props {
  municipioReferencia: string
  onAnalisarSegmento: (id: string) => void
}
const inteiro = new Intl.NumberFormat('pt-BR')
const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
const sinal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2, signDisplay: 'exceptZero' })
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const compacta = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 2 })
const campo = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100'
const painel = 'min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm'

function Indicadores({ titulo, itens }: { titulo: string; itens: { nome: string; valor: string; fonte: string }[] }) {
  return <article className={painel}>
    <h4 className="font-semibold text-slate-800">{titulo}</h4>
    <dl className="mt-2 divide-y divide-slate-100">
      {itens.map(i => <div key={i.nome} className="flex flex-wrap items-center justify-between gap-2 py-3">
        <dt className="text-sm text-slate-600">{i.nome}<span className="mt-1 block text-xs text-slate-500">{i.fonte}</span></dt>
        <dd className="text-right text-sm font-semibold tabular-nums text-[#102C28]">{i.valor}</dd>
      </div>)}
    </dl>
  </article>
}

export default function PerfilMunicipal({ municipioReferencia, onAnalisarSegmento }: Props) {
  const [dados, setDados] = useState<DadosInvestRN | null>(null)
  const [erro, setErro] = useState('')
  const [tentativa, setTentativa] = useState(0)
  const [codigo, setCodigo] = useState(municipioReferencia)
  const [categoria, setCategoria] = useState('')
  useEffect(() => {
    let ativo = true
    carregarDados().then(d => { if (ativo) setDados(d) }).catch(e => { if (ativo) setErro(e instanceof Error ? e.message : 'Falha ao carregar os dados.') })
    return () => { ativo = false }
  }, [tentativa])
  const municipios = useMemo(() => [...(dados?.municipios ?? [])].sort((a,b) => a.municipio.localeCompare(b.municipio,'pt-BR')), [dados])
  const perfil = useMemo(() => dados ? calcularPerfil(dados, codigo) : null, [dados, codigo])
  if (erro) return <section role="alert" className="rounded-xl bg-red-50 p-5 text-red-800">{erro} <button type="button" className="underline" onClick={() => { setErro(''); setTentativa(t => t + 1) }}>Tentar novamente</button></section>
  if (!dados) return <section role="status" className={painel}>Carregando indicadores municipais...</section>
  const m = perfil?.municipio
  return <div className="space-y-5">
    <section className={painel}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h3 className="text-lg font-semibold text-slate-800">Explore um município</h3><p className="mt-1 text-sm text-slate-500">A escolha nesta página não altera seu município no cabeçalho.</p></div>
        <label className="block w-full text-xs font-medium text-slate-600 sm:w-72">Município em análise<select className={`${campo} mt-1`} value={codigo} onChange={e => setCodigo(e.target.value)}><option value="">Selecione um município</option>{municipios.map(item => <option key={item.codigo_ibge} value={item.codigo_ibge}>{item.municipio}</option>)}</select></label>
      </div>
    </section>
    {!perfil || !m ? <section className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">Escolha uma cidade para conhecer seus indicadores e sua estrutura empresarial.</section> : <>
      <div><h3 className="text-2xl font-bold text-[#102C28]">{m.municipio}</h3><p className="mt-1 text-xs text-slate-500">Rio Grande do Norte · Código IBGE {m.codigo_ibge}</p></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[{nome:'População residente',valor:inteiro.format(m.populacao),fonte:'IBGE · 2026'},{nome:'Estabelecimentos empresariais',valor:inteiro.format(perfil.estabelecimentos),fonte:'Receita Federal · Out/2026'},{nome:'Renda mediana per capita',valor:moeda.format(m.renda_mediana_per_capita),fonte:'IBGE · Censo 2022'},{nome:'Atividades econômicas distintas',valor:inteiro.format(perfil.atividades),fonte:'CNAEs principais · Out/2026'}].map(i => <article key={i.nome} className={painel}><p className="text-sm text-slate-500">{i.nome}</p><p className="mt-2 break-words text-2xl font-bold tabular-nums text-[#102C28]">{i.valor}</p><p className="mt-2 text-xs text-slate-500">{i.fonte}</p></article>)}
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <Indicadores titulo="Demografia" itens={[
          {nome:'Área territorial',valor:`${decimal.format(m.area_km2)} km²`,fonte:'IBGE · 2025'},
          {nome:'Densidade demográfica',valor:`${decimal.format(m.densidade_demografica)} hab./km²`,fonte:'População 2026 / área 2025'},
          {nome:'Crescimento populacional',valor:`${sinal.format(m.crescimento_populacional_pct)}%`,fonte:'IBGE · 2024–2026'},
        ]}/>
        <Indicadores titulo="Economia e renda" itens={[
          {nome:'PIB total',valor:compacta.format(m.pib_total),fonte:'IBGE · 2023'},
          {nome:'PIB per capita',valor:moeda.format(m.pib_per_capita),fonte:'IBGE · 2023'},
          {nome:'Renda média domiciliar per capita',valor:moeda.format(m.renda_media_per_capita),fonte:'IBGE · Censo 2022'},
        ]}/>
        <Indicadores titulo="Mercado de trabalho" itens={[
          {nome:'Estoque de vínculos formais',valor:inteiro.format(m.estoque_emprego_2026),fonte:'Novo CAGED · Out/2026'},
          {nome:'Variação absoluta do estoque',valor:sinal.format(m.saldo_emprego_12_meses),fonte:'Out/2025 a Out/2026'},
          {nome:'Variação percentual do estoque',valor:m.estoque_emprego_2026-m.saldo_emprego_12_meses>0?`${sinal.format(m.saldo_emprego_12_meses/(m.estoque_emprego_2026-m.saldo_emprego_12_meses)*100)}%`:'N/D',fonte:'Out/2025 a Out/2026'},
        ]}/>
      </div>
      <section className={painel}>
        <h4 className="font-semibold text-slate-800">Referências estaduais</h4><p className="mt-1 text-xs text-slate-500">Taxas comparáveis, calculadas com os totais estaduais e a população de cada território.</p>
        <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[440px] text-sm"><thead className="bg-slate-50 text-xs text-slate-600"><tr><th scope="col" className="px-3 py-3 text-left">Indicador</th><th scope="col" className="px-3 py-3 text-right">{m.municipio}</th><th scope="col" className="px-3 py-3 text-right">RN</th></tr></thead><tbody className="divide-y divide-slate-100">
          {[
            ['Densidade demográfica (hab./km²)',m.densidade_demografica,perfil.estado.populacao/perfil.estado.area],
            ['Estabelecimentos por mil habitantes',perfil.estabelecimentos/m.populacao*1000,perfil.estabelecimentosRN/perfil.estado.populacao*1000],
            ['Vínculos formais por mil habitantes',m.estoque_emprego_2026/m.populacao*1000,perfil.estado.empregos/perfil.estado.populacao*1000],
            ['Variação do estoque de empregos por mil habitantes',m.saldo_emprego_por_mil_habitantes,perfil.estado.saldo/perfil.estado.populacao*1000],
          ].map(([nome,local,rn]) => <tr key={String(nome)}><th scope="row" className="px-3 py-3 text-left font-normal text-slate-600">{nome}</th><td className="px-3 py-3 text-right font-semibold tabular-nums">{decimal.format(Number(local))}</td><td className="px-3 py-3 text-right tabular-nums text-slate-600">{decimal.format(Number(rn))}</td></tr>)}
        </tbody></table></div>
        <p className="mt-3 text-xs text-slate-500">Fontes: IBGE (população 2026, área 2025), Receita Federal e Novo CAGED (outubro/2026; variação desde outubro/2025).</p>
      </section>
      <section className={painel}>
        <div className="flex flex-wrap items-end justify-between gap-3"><div><h4 className="font-semibold text-slate-800">Segmentos de negócio</h4><p className="mt-1 text-xs text-slate-500">{perfil.segmentos.length} segmentos do catálogo InvestRN, incluindo os sem estabelecimentos cadastrados.</p></div><label className="w-full text-xs font-medium text-slate-600 sm:w-64">Ramo de atuação<select className={`${campo} mt-1`} value={categoria} onChange={e=>setCategoria(e.target.value)}><option value="">Todos os ramos</option>{CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}</select></label></div>
        <div className="mt-4 max-h-[540px] overflow-auto"><table className="w-full min-w-[650px] text-sm"><thead className="sticky top-0 bg-slate-50 text-xs text-slate-600"><tr><th scope="col" className="px-3 py-3 text-left">Segmento</th><th scope="col" className="px-3 py-3 text-right">Estabelecimentos locais</th><th scope="col" className="px-3 py-3 text-right">Local / 10 mil hab.</th><th scope="col" className="px-3 py-3 text-right">RN / 10 mil hab.</th><th scope="col" className="px-3 py-3 text-right">Análise</th></tr></thead><tbody className="divide-y divide-slate-100">
          {perfil.segmentos.filter(s=>!categoria||s.categoria===categoria).map(s=><tr key={s.id} className="hover:bg-slate-50"><th scope="row" className="px-3 py-3 text-left font-medium text-slate-800">{s.nome}<span className="mt-0.5 block text-xs font-normal text-slate-500">{s.categoria}</span></th><td className="px-3 py-3 text-right tabular-nums">{inteiro.format(s.local)}</td><td className="px-3 py-3 text-right tabular-nums">{decimal.format(s.taxaLocal)}</td><td className="px-3 py-3 text-right tabular-nums text-slate-600">{decimal.format(s.taxaRN)}</td><td className="px-3 py-3 text-right"><button type="button" onClick={()=>onAnalisarSegmento(s.id)} className="rounded-md border border-emerald-200 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-50">Analisar</button></td></tr>)}
        </tbody></table></div>
        <p className="mt-4 text-xs leading-relaxed text-slate-500">Fonte: Receita Federal · outubro/2026. As taxas representam os estabelecimentos ativos cadastrados nos CNAEs principais do segmento, sem adicionar um estabelecimento hipotético. Zero não prova ausência de concorrência. O botão Analisar abre o ranking estadual para o segmento escolhido.</p>
      </section>
    </>}
  </div>
}
