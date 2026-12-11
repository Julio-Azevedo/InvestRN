import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { CSSProperties } from 'react'
import { ORDEM_CRITERIOS } from '../decision/normalizacao'
import { NOMES, GRUPOS, calcularPreferencias, preferenciasIniciais } from '../decision/preferencias'

interface Props {
  preferencias: number[]
  onAplicar: (preferencias: number[]) => void
}

// A ordem é a mesma das sete comparações usadas por calcularPreferencias.
// Alterações exclusivamente na apresentação: a matriz, escala e motor são preservados.
const perguntas = [
  'Para seu negócio, é mais importante alcançar consumidores ou encontrar um ambiente de negócios favorável?',
  'Você prefere uma cidade com mais moradores ou uma cidade onde os moradores estão mais concentrados?',
  'É mais importante alcançar muitas pessoas ou atender a uma população com maior poder de compra?',
  'Você valoriza mais a concentração de moradores ou o poder de compra da população?',
  'Você prefere enfrentar menos concorrentes por habitante ou atuar em uma cidade cuja população está crescendo?',
  'Você prefere menor pressão da concorrência ou um município que vem ampliando o emprego formal?',
  'Para o futuro do seu negócio, é mais importante o crescimento da população ou a expansão do emprego formal?',
]
const comparacoes = GRUPOS.flatMap(g => g.pares.map(par => ({ grupo: g.titulo, a: par[0]!, b: par[1]! })))
const ajuda: Record<string, string> = {
  'Potencial de mercado': 'Avalia quantas pessoas podem comprar na cidade, onde vivem e quanto dinheiro têm para gastar.',
  'Ambiente de negócios': 'Avalia a concorrência e se a cidade está ganhando moradores e empregos.',
  [NOMES.populacao]: 'É o número de pessoas que moram na cidade. Mais moradores podem significar mais clientes.',
  [NOMES.densidade_demografica]: 'Mostra quantas pessoas vivem, em média, em cada quilômetro quadrado da cidade.',
  [NOMES.renda_mediana_per_capita]: 'É uma referência de renda por pessoa. Metade da população fica abaixo desse valor e metade acima.',
  [NOMES.densidade_competitiva_projetada]: 'Mostra quantos negócios do mesmo ramo haveria para cada 10 mil moradores, contando também o seu futuro negócio. Quanto menor, menos concorrência por habitante.',
  [NOMES.crescimento_populacional_pct]: 'Mostra se a cidade ganhou ou perdeu moradores entre 2024 e 2026.',
  [NOMES.saldo_emprego_por_mil_habitantes]: 'Mostra quantos empregos com carteira assinada a cidade ganhou ou perdeu em um ano, para cada mil moradores.',
}
const pct = (n: number) => n.toLocaleString('pt-BR', { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2 })
const intensidades = ['', 'moderadamente mais importante', 'fortemente mais importante', 'muito mais importante', 'extremamente mais importante']
const botao = 'rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-emerald-600'
const primario = 'rounded-lg bg-[#167D59] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#102C28] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600'

// A largura explícita e o portal evitam que o balão seja comprimido pelos
// elementos flexíveis do formulário ou cortado pelos limites do painel.
const espacoBotao: CSSProperties = {
  minHeight: 42, minWidth: 116, padding: '10px 20px',
  whiteSpace: 'nowrap', flexShrink: 0,
}

function Ajuda({ nome, direita = false }: { nome: string; direita?: boolean }) {
  const id = useId()
  const ancora = useRef<HTMLButtonElement>(null)
  const balão = useRef<HTMLSpanElement>(null)
  const [posicao, setPosicao] = useState<{ left: number; top: number; width: number; acima: boolean } | null>(null)
  const [aberto, setAberto] = useState(false)
  const texto = ajuda[nome]
  function abrir() {
    const rect = ancora.current?.getBoundingClientRect()
    if (!rect) return
    const width = Math.min(300, window.innerWidth - 24)
    const left = Math.max(12, Math.min(direita ? rect.right - width : rect.left, window.innerWidth - width - 12))
    const acima = window.innerHeight - rect.bottom < 170 && rect.top > 170
    setPosicao({ left, top: acima ? rect.top - 8 : rect.bottom + 8, width, acima })
    setAberto(true)
  }
  useEffect(() => {
    if (!aberto) return
    const fechar = () => setAberto(false)
    const fora = (e: PointerEvent) => {
      if (e.target instanceof Node && !ancora.current?.contains(e.target) && !balão.current?.contains(e.target)) fechar()
    }
    window.addEventListener('resize', fechar)
    window.addEventListener('scroll', fechar, true)
    document.addEventListener('pointerdown', fora)
    return () => {
      window.removeEventListener('resize', fechar)
      window.removeEventListener('scroll', fechar, true)
      document.removeEventListener('pointerdown', fora)
    }
  }, [aberto])
  if (!texto) return null
  return <span className="relative inline-flex shrink-0 align-middle" onMouseEnter={abrir} onMouseLeave={() => setAberto(false)}>
    <button ref={ancora} type="button" aria-label={`O que significa ${nome}?`} aria-describedby={aberto ? id : undefined} aria-expanded={aberto}
      onFocus={abrir} onBlur={() => setAberto(false)} onClick={abrir}
      onKeyDown={e => { if (e.key === 'Escape') setAberto(false) }}
      style={{ width: 22, height: 22, minWidth: 22, padding: 0, flexShrink: 0 }}
      className="inline-flex items-center justify-center rounded-full border border-emerald-700/40 bg-white text-xs font-semibold text-[#167D59] hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-600">?</button>
    {aberto && posicao && createPortal(<span ref={balão} id={id} role="tooltip"
      style={{ position: 'fixed', zIndex: 9999, left: posicao.left, top: posicao.top, width: posicao.width, maxWidth: 'none', boxSizing: 'border-box', padding: '12px 14px', fontSize: 14, lineHeight: 1.55, whiteSpace: 'normal', overflowWrap: 'break-word', pointerEvents: 'none', transform: posicao.acima ? 'translateY(-100%)' : undefined }}
      className="block rounded-lg bg-[#102C28] text-left font-normal text-white shadow-lg">{texto}</span>, document.body)}
  </span>
}

function descricao(a: string, b: string, v: number) {
  if (v === 0) return 'Ambos têm a mesma importância.'
  return `${v < 0 ? a : b} é ${intensidades[Math.abs(v)]} que ${v < 0 ? b : a}.`
}

export default function PreferenciasAHP({ preferencias, onAplicar }: Props) {
  const [rascunho, setRascunho] = useState(() => [...preferencias])
  const [etapa, setEtapa] = useState(0)
  const [grupoRevisao, setGrupoRevisao] = useState<'mercado' | 'ambiente' | null>(null)
  const total = comparacoes.length
  const revisao = etapa >= total
  const atual = comparacoes[Math.min(etapa, total - 1)]!
  const valor = rascunho[etapa] ?? 0
  const frase = descricao(atual.a, atual.b, valor)
  const resultado = calcularPreferencias(rascunho)
  const alterado = rascunho.some((v, i) => v !== preferencias[i])
  const indicesRevisao = grupoRevisao === 'mercado' ? [1, 2, 3] : [4, 5, 6]
  const crGrupo = grupoRevisao === 'mercado' ? resultado.crMercado : resultado.crAmbiente
  const corrigido = crGrupo <= .1
  function atualizarResposta(indice: number, novo: number) {
    setRascunho(anterior => anterior.map((v, i) => i === indice ? novo : v))
  }
  function abrirRevisao(grupo: 'mercado' | 'ambiente') {
    setEtapa(total)
    setGrupoRevisao(grupo)
  }
  return <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6" aria-label="Configuração de prioridades AHP">
    <div className="w-full min-w-0" style={{ width: '100%', maxWidth: 'none', margin: 0 }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-slate-800">Configuração de prioridades</h3>
        <span className="text-xs font-medium text-slate-500">{grupoRevisao ? 'Correção de preferências' : revisao ? 'Revisão final' : `${etapa + 1} de ${total}`}</span>
      </div>
      <div className="mt-3 flex gap-1" style={{ display: 'flex', gap: 4, marginTop: 12 }} role="progressbar" aria-label="Progresso do questionário" aria-valuemin={0} aria-valuemax={total} aria-valuenow={revisao ? total : etapa + 1}>
        {comparacoes.map((_, i) => <div key={i} style={{ height: 6, flex: 1, backgroundColor: revisao || i <= etapa ? '#167D59' : '#e2e8f0' }} className={`h-1.5 flex-1 rounded-full ${revisao || i <= etapa ? 'bg-[#167D59]' : 'bg-slate-100'}`}/>)}
      </div>
      {grupoRevisao ? <div className="mt-5" style={{ marginTop: 24 }}>
        <h4 className="font-semibold text-slate-800">{grupoRevisao === 'mercado' ? 'Rever potencial de mercado' : 'Rever ambiente de negócios'}</h4>
        <p className="mt-1 text-sm text-slate-500">Ajuste apenas as respostas deste grupo que precisam mudar. As outras respostas serão mantidas.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: 20, marginTop: 20 }}>
          {indicesRevisao.map(indice => {
            const par = comparacoes[indice]!
            const v = rascunho[indice] ?? 0
            const texto = descricao(par.a, par.b, v)
            return <div key={indice} className="rounded-xl border border-slate-200 bg-white" style={{ padding: 18, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h5 className="text-sm font-semibold leading-relaxed text-slate-800" style={{ minHeight: '3em' }}>{perguntas[indice]}</h5>
              <div className="flex items-start justify-between text-sm text-slate-700" style={{ gap: 14 }}>
                <div className="flex items-start" style={{ gap: 6, minWidth: 0, maxWidth: '49%' }}><span>{par.a}</span><Ajuda nome={par.a}/></div>
                <div className="flex items-start justify-end text-right" style={{ gap: 6, minWidth: 0, maxWidth: '49%' }}><span>{par.b}</span><Ajuda nome={par.b} direita/></div>
              </div>
              <input type="range" min={-4} max={4} step={1} value={v} aria-label={`${par.a} versus ${par.b}`} aria-valuetext={texto} onChange={e => atualizarResposta(indice, Number(e.target.value))} className="block h-8 w-full cursor-pointer accent-[#167D59]"/>
              <p className="rounded-lg bg-emerald-50 text-center text-sm font-medium text-[#102C28]" style={{ padding: 12, marginTop: 'auto' }}>{texto}</p>
            </div>
          })}
        </div>
        <div role="status" className={`rounded-lg text-sm ${corrigido ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`} style={{ padding: 16, marginTop: 20 }}>
          <strong>{corrigido ? 'Grupo corrigido!' : 'Ainda existem respostas contraditórias neste grupo.'}</strong>
          <p className="mt-1 text-xs">Razão de consistência: {pct(crGrupo)} · Limite: 10%.</p>
          <p className="mt-2">{corrigido ? 'Você já pode voltar à revisão final, sem repetir as outras perguntas.' : 'Experimente ajustar uma das comparações até que suas escolhas sejam coerentes entre si.'}</p>
        </div>
        <div className="flex flex-wrap justify-end" style={{ marginTop: 20, gap: 12 }}>
          <button type="button" className={corrigido ? primario : botao} style={espacoBotao} onClick={() => setGrupoRevisao(null)}>{corrigido ? 'Concluir correção e voltar ao resultado →' : 'Voltar à revisão final'}</button>
        </div>
      </div> : !revisao ? <div key={etapa} className="mt-5">
        <p className="text-xs font-medium uppercase tracking-wide text-[#167D59]">{atual.grupo}</p>
        <h4 className="mt-2 text-base font-semibold leading-relaxed text-slate-800 sm:text-lg">{perguntas[etapa]}</h4>
        <div className="mt-5 flex items-start justify-between gap-5 text-sm font-medium text-slate-700">
          <div className="flex max-w-[48%] items-start gap-1.5"><span>{atual.a}</span><Ajuda nome={atual.a}/></div>
          <div className="flex max-w-[48%] items-start justify-end gap-1.5 text-right"><span>{atual.b}</span><Ajuda nome={atual.b} direita/></div>
        </div>
        <input type="range" min={-4} max={4} step={1} value={valor} aria-label={`${atual.a} versus ${atual.b}`} aria-valuetext={frase}
          onChange={e => atualizarResposta(etapa, Number(e.target.value))}
          className="mt-3 block h-8 w-full cursor-pointer accent-[#167D59]"/>
        <div className="flex justify-between gap-2 text-[10px] text-slate-500 sm:text-xs"><span>Priorizar esquerda</span><span>Igual</span><span>Priorizar direita</span></div>
        <p aria-live="polite" className="mt-3 rounded-lg bg-emerald-50 px-3 py-3 text-center text-sm font-medium text-[#102C28]">{frase}</p>
        <div className="mt-4 flex flex-wrap justify-between gap-3">
          <button type="button" className={botao} style={espacoBotao} disabled={etapa === 0} onClick={() => setEtapa(e => Math.max(0, e - 1))}>← Anterior</button>
          <button type="button" className={primario} style={espacoBotao} onClick={() => setEtapa(e => Math.min(total, e + 1))}>{etapa === total - 1 ? 'Revisar preferências' : 'Próxima →'}</button>
        </div>
      </div> : <div className="mt-5">
        <h4 className="font-semibold text-slate-800">Pesos calculados pelo AHP</h4>
        <p className="mt-1 text-sm text-slate-500">Confira as prioridades antes de atualizar o ranking dos municípios.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '20px 28px', marginTop: 20 }}>
          {ORDEM_CRITERIOS.map(c => <div key={c} className="rounded-lg border border-slate-200 bg-white" style={{ minWidth: 0, padding: 16 }}>
            <div className="flex items-start justify-between text-sm" style={{ gap: 16 }}><div className="flex items-start" style={{ gap: 6, minWidth: 0 }}><span>{NOMES[c]}</span><Ajuda nome={NOMES[c]} direita/></div><strong className="shrink-0 tabular-nums text-[#102C28]" style={{ fontSize: 16, whiteSpace: 'nowrap' }}>{pct(resultado.pesos[c])}</strong></div>
            <div className="rounded-full bg-slate-100" style={{ height: 8, marginTop: 14, backgroundColor: '#e9eef2' }}><div className="rounded-full bg-[#167D59]" style={{ height: 8, backgroundColor: '#167D59', width: `${resultado.pesos[c] * 100}%` }}/></div>
          </div>)}
        </div>
        <div className={`mt-5 rounded-lg p-3 text-sm ${resultado.consistente ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`} role="status">
          <strong>{resultado.consistente ? 'Preferências consistentes' : 'Algumas preferências precisam de revisão'}</strong>
          <p className="mt-1 text-xs">Razão de consistência — mercado: {pct(resultado.crMercado)}; ambiente: {pct(resultado.crAmbiente)}. Limite: 10% por grupo.</p>
          {!resultado.consistente && <><p className="mt-2">Algumas respostas se contradizem. Revise as comparações do grupo indicado para aplicar as preferências.</p><div className="mt-3 flex flex-wrap gap-2">{resultado.crMercado > .1 && <button type="button" className={botao} style={espacoBotao} onClick={() => abrirRevisao('mercado')}>Rever mercado</button>}{resultado.crAmbiente > .1 && <button type="button" className={botao} style={espacoBotao} onClick={() => abrirRevisao('ambiente')}>Rever ambiente de negócios</button>}</div></>}
        </div>
        <div className="mt-4 flex flex-wrap justify-between gap-3">
          <button type="button" className={botao} style={espacoBotao} onClick={() => setEtapa(total - 1)}>← Anterior</button>
          <button type="button" className={primario} style={espacoBotao} disabled={!resultado.consistente} onClick={() => onAplicar([...rascunho])}>Aplicar preferências</button>
        </div>
        <p className="mt-2 text-xs text-slate-500">{alterado ? 'Alterações ainda não aplicadas.' : 'Nenhuma alteração nos pesos atuais.'}</p>
      </div>}
      <div className="mt-5 border-t border-slate-100 pt-3 text-center">
        <button type="button" className="rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-emerald-800" onClick={() => { setRascunho(preferenciasIniciais()); setGrupoRevisao(null); setEtapa(0) }}>Restaurar preferências</button>
      </div>
      <details className="mt-2 text-xs text-slate-500"><summary className="cursor-pointer">Como são calculadas as prioridades?</summary><p className="mt-2 leading-relaxed">AHP hierárquico: sete comparações em três matrizes. Os pesos locais são multiplicados pelos pesos dos grupos. A escala interna utiliza 1, 3, 5, 7 e 9 e seus recíprocos. Os seis critérios permanecem no índice.</p></details>
    </div>
  </section>
}
