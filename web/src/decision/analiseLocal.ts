import type { FeatureCollection, Geometry } from 'geojson'
import type { Segmento } from './segmentos'
type Contagens = Record<string,number>
export type AreaProps = {id:string; nome:string; populacao:number|null; urbano:boolean; contagens:Contagens}
export type DadosLocais = {codigo:string; referencia:string; origem:'bairros'|'setores'|'nenhuma'; total:Contagens; atribuidos:Contagens; bairros:{nome:string;contagens:Contagens}[]; malha:FeatureCollection<Geometry,AreaProps>}
export const somar=(c:Contagens,s:Segmento)=>[...new Set(s.cnaes)].reduce((n,k)=>n+(c[k]??0),0)
const cache=new Map<string,Promise<DadosLocais|null>>()
export function carregarLocal(codigo:string){
 if(!cache.has(codigo))cache.set(codigo,fetch(`${import.meta.env.BASE_URL}data/analise-local/${codigo}.json`).then(async r=>{if(r.status===404)return null;if(!r.ok)throw Error(`HTTP ${r.status}`);const d=await r.json() as DadosLocais;if(d.codigo!==codigo||d.referencia!=='2026-10'||!Array.isArray(d.malha?.features))throw Error('Base territorial inválida');return d}).catch(e=>{cache.delete(codigo);throw e}))
 return cache.get(codigo)!
}
// Os pontos do Google não entram neste cálculo. A população é do Censo 2022.
export function resumoLocal(d:DadosLocais,s:Segmento){
 const total=somar(d.total,s), atribuidos=somar(d.atribuidos,s)
 const faltantes=Math.max(0,total-atribuidos)
 const areas=d.malha.features.map(f=>({...f.properties,total:somar(f.properties.contagens,s)}))
 const max=Math.max(1,...areas.map(a=>a.total))
 // Limite superior conservador: todos os registros não atribuídos poderiam estar nesta área.
 // Não é uma estimativa da quantidade real nem uma probabilidade de sucesso.
 const sugestoes=(atribuidos>0||total===0?areas:[])
   .filter(a=>a.urbano&&a.populacao!==null&&a.populacao>=(d.origem==='bairros'?500:200))
   .map(a=>({...a,taxaMin:a.total/a.populacao!*1000,taxaMax:(a.total+faltantes)/a.populacao!*1000}))
   .sort((a,b)=>a.taxaMax-b.taxaMax||b.populacao!-a.populacao!||a.id.localeCompare(b.id)).slice(0,3)
 const candidatos=new Set(sugestoes.map(a=>a.id))
 const features=d.malha.features.map((f,i)=>{const a=areas[i]!;const cor=a.total===0?'#94a3b8':a.total/max<=.25?'#fde68a':a.total/max<=.5?'#fbbf24':a.total/max<=.75?'#f97316':'#b91c1c';return {...f,properties:{nome:a.nome,total:a.total,populacao:a.populacao,cor,candidato:candidatos.has(a.id)}}})
 return {total,atribuidos,faltantes,cobertura:total>0?atribuidos/total:null,areas,sugestoes,malha:{type:'FeatureCollection' as const,features},bairros:d.bairros.map(b=>({nome:b.nome,total:somar(b.contagens,s)})).filter(b=>b.total>0).sort((a,b)=>b.total-a.total||a.nome.localeCompare(b.nome,'pt-BR'))}
}
