import { calcularAHP } from './ahp.ts'
import { ORDEM_CRITERIOS } from './normalizacao.ts'
import type { Criterio } from './normalizacao.ts'

export const NOMES: Record<Criterio, string> = {
  populacao: 'População residente',
  densidade_demografica: 'Densidade demográfica',
  renda_mediana_per_capita: 'Renda mediana per capita',
  crescimento_populacional_pct: 'Crescimento populacional',
  densidade_competitiva_projetada: 'Menor concorrência projetada',
  saldo_emprego_por_mil_habitantes: 'Saldo de empregos por mil habitantes',
}

const MERCADO: Criterio[] = ['populacao','densidade_demografica','renda_mediana_per_capita']
const AMBIENTE: Criterio[] = ['densidade_competitiva_projetada','crescimento_populacional_pct','saldo_emprego_por_mil_habitantes']
export const GRUPOS = [
  {titulo:'Prioridade geral', pares:[['Potencial de mercado','Ambiente de negócios']]},
  {titulo:'Potencial de mercado', pares:[[NOMES[MERCADO[0]!],NOMES[MERCADO[1]!]],[NOMES[MERCADO[0]!],NOMES[MERCADO[2]!]],[NOMES[MERCADO[1]!],NOMES[MERCADO[2]!]]]},
  {titulo:'Ambiente de negócios', pares:[[NOMES[AMBIENTE[0]!],NOMES[AMBIENTE[1]!]],[NOMES[AMBIENTE[0]!],NOMES[AMBIENTE[2]!]],[NOMES[AMBIENTE[1]!],NOMES[AMBIENTE[2]!]]]},
]
export const INTENSIDADES = [1,3,5,7,9]
export function preferenciasIniciais(): number[] { return Array<number>(7).fill(0) }
export function razao(valor:number):number {
  if (!Number.isInteger(valor) || Math.abs(valor)>4) throw new Error('Preferência inválida.')
  const intensidade=INTENSIDADES[Math.abs(valor)]!
  return valor<0 ? intensidade : 1/intensidade
}
function matrizLocal(n:number, valores:number[]):number[][] {
  const m=Array.from({length:n},()=>Array<number>(n).fill(1)); let k=0
  for(let i=0;i<n;i++) for(let j=i+1;j<n;j++) {const r=razao(valores[k++]!);m[i]![j]=r;m[j]![i]=1/r}
  return m
}
export function calcularPreferencias(valores:number[]) {
  if(valores.length!==7) throw new Error('São necessárias sete comparações.')
  const geral=calcularAHP(matrizLocal(2,valores.slice(0,1)))
  const mercado=calcularAHP(matrizLocal(3,valores.slice(1,4)))
  const ambiente=calcularAHP(matrizLocal(3,valores.slice(4,7)))
  const pesos={} as Record<Criterio,number>
  MERCADO.forEach((c,i)=>{pesos[c]=geral.pesos[0]!*mercado.pesos[i]!})
  AMBIENTE.forEach((c,i)=>{pesos[c]=geral.pesos[1]!*ambiente.pesos[i]!})
  const cr=Math.max(geral.cr,mercado.cr,ambiente.cr)
  // Matriz equivalente de razões dos pesos globais; o motor existente recupera
  // esses pesos pela normalização. A consistência dos julgamentos é verificada
  // nas matrizes LOCAIS, não nesta matriz construída a partir dos pesos.
  const matriz=ORDEM_CRITERIOS.map(a=>ORDEM_CRITERIOS.map(b=>pesos[a]/pesos[b]))
  return {pesos, matriz, cr, consistente:geral.consistente&&mercado.consistente&&ambiente.consistente, crMercado:mercado.cr, crAmbiente:ambiente.cr}
}
