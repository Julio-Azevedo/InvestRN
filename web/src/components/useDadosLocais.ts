import { useEffect, useState } from 'react'
import { carregarLocal, type DadosLocais } from '../decision/analiseLocal'
export default function useDadosLocais(codigo:string){
 const [estado,setEstado]=useState<{codigo:string;dados:DadosLocais|null;erro:string;carregando:boolean}>({codigo:'',dados:null,erro:'',carregando:true})
 useEffect(()=>{let ativo=true;if(!codigo)return;setEstado({codigo,dados:null,erro:'',carregando:true});carregarLocal(codigo).then(d=>{if(ativo)setEstado({codigo,dados:d,erro:'',carregando:false})}).catch(()=>{if(ativo)setEstado({codigo,dados:null,erro:'Não foi possível carregar os agregados territoriais.',carregando:false})});return()=>{ativo=false}},[codigo])
 return estado.codigo===codigo?estado:{codigo,dados:null,erro:'',carregando:true}
}
