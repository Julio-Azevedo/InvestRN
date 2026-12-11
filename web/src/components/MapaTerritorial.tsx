import {useEffect,useRef} from 'react'
import * as L from 'leaflet'
import type {FeatureCollection,Geometry} from 'geojson'
import 'leaflet/dist/leaflet.css'
export default function MapaTerritorial({limite,calor}:{limite:FeatureCollection<Geometry>|null;calor:FeatureCollection<Geometry,{nome:string;total:number;populacao:number|null;cor:string;candidato?:boolean}>|null}){
 const el=useRef<HTMLDivElement>(null)
 useEffect(()=>{if(!el.current||!limite)return;const m=L.map(el.current,{scrollWheelZoom:false});m.attributionControl.setPrefix(false);m.attributionControl.addAttribution('IBGE · malhas 2022/2025');const l=L.geoJSON(limite,{style:{color:'#167d59',weight:2,fillColor:'#167d59',fillOpacity:.09}}).addTo(m);if(calor)L.geoJSON(calor,{style:f=>({color:f?.properties.candidato?'#2563eb':'#64748b',weight:f?.properties.candidato?2.5:.6,fillColor:f?.properties.cor??'#94a3b8',fillOpacity:.5}),onEachFeature:(f,layer)=>{const div=document.createElement('div');div.textContent=`${f.properties.nome}: ${f.properties.total} registros atribuídos${f.properties.candidato?' · área para investigação':''}`;layer.bindTooltip(div)}}).addTo(m);if(l.getBounds().isValid())m.fitBounds(l.getBounds(),{padding:[12,12]});const obs=new ResizeObserver(()=>m.invalidateSize());obs.observe(el.current);return()=>{obs.disconnect();m.remove()}},[limite,calor])
 return <div ref={el} className="h-[420px] w-full rounded-lg bg-[#eef4f1]" aria-label="Mapa territorial independente do Google"/>
}
