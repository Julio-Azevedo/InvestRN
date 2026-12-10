export const PAGINAS = [
  {id:'visao-geral',titulo:'Visão geral',descricao:'Panorama econômico e empresarial do Rio Grande do Norte.'},
  {id:'oportunidades',titulo:'Análise de oportunidades',descricao:'Explore municípios e segmentos de negócio de acordo com suas prioridades.'},
  {id:'perfil-municipal',titulo:'Perfil municipal',descricao:'Explore os indicadores individuais de cada município.'},
  {id:'metodologia',titulo:'Sobre',descricao:'Conheça o InvestRN, suas fontes e o modelo de apoio à decisão.'},
] as const
export type Pagina=typeof PAGINAS[number]['id']
interface SidebarProps {paginaAtual:Pagina; onNavegar:(pagina:Pagina)=>void}
export default function Sidebar({paginaAtual,onNavegar}:SidebarProps) {
  return <aside className="flex w-full flex-col bg-[#102C28] text-white lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0">
    <div className="border-b border-white/10 px-6 py-7"><h1 className="text-3xl font-bold tracking-tight">Invest<span className="text-emerald-400">RN</span></h1><p className="mt-2 text-xs text-emerald-200/70">Inteligência empresarial</p></div>
    <nav aria-label="Navegação principal" className="flex-1 px-4 py-6"><p className="mb-3 px-3 text-[11px] font-semibold tracking-widest text-emerald-200/50">PLATAFORMA</p><div className="space-y-1">{PAGINAS.map(pagina=><button key={pagina.id} type="button" aria-current={paginaAtual===pagina.id?'page':undefined} onClick={()=>onNavegar(pagina.id)} className={`w-full cursor-pointer rounded-lg px-3 py-3 text-left text-sm font-medium transition-colors ${paginaAtual===pagina.id?'bg-emerald-400/15 text-emerald-300':'text-emerald-50/70 hover:bg-white/5 hover:text-white'}`}>{pagina.titulo}</button>)}</div></nav>
    <div className="border-t border-white/10 px-6 py-5"><p className="text-xs text-emerald-100/70">Sistema de Apoio à Decisão</p><p className="mt-1 text-[11px] text-emerald-100/40">Projeto acadêmico · v1.0</p></div>
  </aside>
}
