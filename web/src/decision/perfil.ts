import type { DadosInvestRN } from '../services/dados.ts'
import { SEGMENTOS, dadosDoSegmento } from './segmentos.ts'

export function calcularPerfil(dados: DadosInvestRN, codigo: string) {
  const municipio = dados.municipios.find(m => m.codigo_ibge === codigo)
  if (!municipio) return null
  let estabelecimentos = 0, estabelecimentosRN = 0, atividades = 0
  for (const grupo of Object.values(dados.estabelecimentos)) {
    const quantidade = grupo[codigo] ?? 0
    estabelecimentos += quantidade
    if (quantidade > 0) atividades++
    for (const valor of Object.values(grupo)) estabelecimentosRN += valor
  }
  const estado = dados.municipios.reduce((s, m) => ({
    populacao: s.populacao + m.populacao,
    area: s.area + m.area_km2,
    empregos: s.empregos + m.estoque_emprego_2026,
    saldo: s.saldo + m.saldo_emprego_12_meses,
  }), { populacao: 0, area: 0, empregos: 0, saldo: 0 })
  const segmentos = SEGMENTOS.map(s => {
    const grupo = dadosDoSegmento(dados, s).estabelecimentos[s.id] ?? {}
    const local = grupo[codigo] ?? 0
    const rn = Object.values(grupo).reduce((total, n) => total + n, 0)
    return { ...s, local, rn, taxaLocal: local / municipio.populacao * 10000, taxaRN: rn / estado.populacao * 10000 }
  }).sort((a,b) => b.local - a.local || a.nome.localeCompare(b.nome,'pt-BR'))
  return { municipio, estabelecimentos, estabelecimentosRN, atividades, estado, segmentos }
}
