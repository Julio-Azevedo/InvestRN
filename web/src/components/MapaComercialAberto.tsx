import { useEffect, useRef, useState } from "react";
import * as L from "leaflet";
import type { FeatureCollection, Geometry } from "geojson";
import type { AreaMapa, LocalComercial } from "../decision/mapaAberto";
import "leaflet/dist/leaflet.css";

interface Props {
  limite: FeatureCollection<Geometry>;
  areas: FeatureCollection<Geometry, AreaMapa> | null;
  pontos: LocalComercial[];
  concentracao: boolean;
  marcadores: boolean;
  ruas: boolean;
  destacar: boolean;
}

function texto(p: LocalComercial) {
  const div = document.createElement("div");

  const nome = document.createElement("strong");
  nome.textContent = p.nome;
  div.append(nome);

  for (const t of [
    p.endereco || "Endereço não informado",
    "Fonte: Overture Maps · categoria " + p.categoria,
  ]) {
    const linha = document.createElement("div");
    linha.textContent = t;
    div.append(linha);
  }

  return div;
}

export default function MapaComercialAberto({
  limite,
  areas,
  pontos,
  concentracao,
  marcadores,
  ruas,
  destacar,
}: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const [falha, setFalha] = useState(false);

  useEffect(() => {
    if (!el.current) return;

    const m = L.map(el.current, {
      scrollWheelZoom: false,
      preferCanvas: true,
    });

    map.current = m;
    m.attributionControl.setPrefix(false);
    m.attributionControl.addAttribution(
      'IBGE · 2022/2025 | <a href="https://overturemaps.org/">Overture Maps Foundation</a>',
    );

    const l = L.geoJSON(limite, {
      interactive: false,
      style: {
        color: "#155e4b",
        weight: 2.5,
        fillColor: "#167d59",
        fillOpacity: 0.06,
      },
    }).addTo(m);

    if (l.getBounds().isValid()) {
      m.fitBounds(l.getBounds(), { padding: [16, 16], maxZoom: 16 });
    }

    const obs = new ResizeObserver(() => m.invalidateSize());
    obs.observe(el.current);

    return () => {
      obs.disconnect();
      m.remove();
      map.current = null;
    };
  }, [limite]);

  useEffect(() => {
    const m = map.current;
    if (!m || !ruas) return;

    setFalha(false);

    const tiles = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      },
    );

    let erros = 0;
    const erro = () => {
      if (++erros >= 3) {
        tiles.remove();
        setFalha(true);
      }
    };

    tiles.on("tileerror", erro);
    tiles.addTo(m);

    return () => {
      tiles.off("tileerror", erro);
      tiles.remove();
    };
  }, [limite, ruas]);

  useEffect(() => {
    const m = map.current;
    if (!m || !areas) return;

    const layer = L.geoJSON(areas, {
      style: (f) => {
        const p = f?.properties;
        const candidato = !!p?.candidato;

        if (!concentracao && !destacar) {
          return {
            color: "transparent",
            weight: 0,
            fillColor: "transparent",
            fillOpacity: 0,
            opacity: 0,
          };
        }

        if (concentracao) {
          return {
            color: candidato && destacar ? "#2563eb" : "#64748b",
            weight: candidato && destacar ? 2.5 : 0.8,
            fillColor: p?.cor ?? "#94a3b8",
            fillOpacity: candidato && destacar ? 0.52 : 0.38,
            opacity: 1,
          };
        }

        return {
          color: candidato ? "#2563eb" : "transparent",
          weight: candidato ? 2.5 : 0,
          fillColor: candidato ? "#2563eb" : "transparent",
          fillOpacity: candidato ? 0.18 : 0,
          opacity: candidato ? 1 : 0,
        };
      },
      interactive: concentracao || destacar,
      onEachFeature: (f, l) => {
        const p = f.properties;
        const t = document.createElement("div");
        t.textContent = `${p.nome} · ${p.total} local(is) observado(s) · ${p.populacao ?? "sem dado"} moradores (2022)${p.candidato ? " · área sugerida" : ""}`;
        l.bindTooltip(t);
      },
    }).addTo(m);

    return () => {
      layer.remove();
    };
  }, [limite, areas, concentracao, destacar]);

  useEffect(() => {
    const m = map.current;
    if (!m || !concentracao || !pontos.length) return;

    const canvas = document.createElement("canvas");
    Object.assign(canvas.style, {
      position: "absolute",
      left: "0",
      top: "0",
      pointerEvents: "none",
      zIndex: "350",
    });
    m.getContainer().appendChild(canvas);

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) {
      canvas.remove();
      return;
    }

    const desenhar = () => {
      const size = m.getSize();
      canvas.width = Math.max(1, size.x);
      canvas.height = Math.max(1, size.y);
      canvas.style.visibility = "visible";
      ctx.globalCompositeOperation = "lighter";

      for (const p of pontos) {
        const pt = m.latLngToContainerPoint([p.lat, p.lon]);
        const n = m.latLngToContainerPoint([p.lat + 300 / 111320, p.lon]);
        const r = Math.max(2, Math.min(240, Math.abs(n.y - pt.y)));

        if (
          pt.x + r < 0 ||
          pt.y + r < 0 ||
          pt.x - r > size.x ||
          pt.y - r > size.y
        ) {
          continue;
        }

        const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, r);
        g.addColorStop(0, "rgba(255,255,255,0.24)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(pt.x - r, pt.y - r, r * 2, r * 2);
      }

      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < img.data.length; i += 4) {
        const a = img.data[i + 3]! / 255;
        if (a <= 0) continue;

        const t = Math.max(0, Math.min(1, (a - 0.24) / 0.6));
        img.data[i] = Math.round(250 - 65 * t);
        img.data[i + 1] = Math.round(211 - 183 * t);
        img.data[i + 2] = Math.round(73 - 45 * t);
        img.data[i + 3] = Math.round(Math.min(0.72, a * 1.7) * 255);
      }

      ctx.putImageData(img, 0, 0);
    };

    const ocultar = () => {
      canvas.style.visibility = "hidden";
    };

    m.on("movestart zoomstart", ocultar);
    m.on("moveend zoomend resize", desenhar);
    desenhar();

    return () => {
      m.off("movestart zoomstart", ocultar);
      m.off("moveend zoomend resize", desenhar);
      canvas.remove();
    };
  }, [limite, pontos, concentracao]);

  useEffect(() => {
    const m = map.current;
    if (!m || !marcadores) return;

    const group = L.layerGroup();

    for (const p of pontos) {
      const label = document.createElement("span");
      label.textContent = p.nome;

      L.circleMarker([p.lat, p.lon], {
        radius: 5,
        color: "#fff",
        weight: 1.4,
        fillColor: "#12654c",
        fillOpacity: 1,
      })
        .bindTooltip(label)
        .bindPopup(texto(p))
        .addTo(group);
    }

    group.addTo(m);

    if (pontos.length) {
      const b = L.latLngBounds(pontos.map((p) => L.latLng(p.lat, p.lon)));
      if (b.isValid()) m.fitBounds(b, { padding: [35, 35], maxZoom: 15 });
    }

    return () => {
      group.remove();
    };
  }, [limite, pontos, marcadores]);

  return (
    <>
      <div className="mb-2 flex justify-end">
        <button
          type="button"
          className="rounded-md border border-slate-200 px-2 py-1 text-xs"
          onClick={() => {
            const m = map.current;
            if (m) {
              const b = L.geoJSON(limite).getBounds();
              if (b.isValid())
                m.fitBounds(b, { padding: [16, 16], maxZoom: 16 });
            }
          }}
        >
          Enquadrar município
        </button>
      </div>

      <div
        ref={el}
        className="h-[460px] w-full rounded-lg bg-[#edf3ef]"
        aria-label="Mapa comercial com dados abertos"
      />

      {ruas && falha && (
        <p className="mt-2 text-xs text-amber-800">
          Mapa de ruas indisponível. Os limites e pontos próprios continuam
          visíveis. Desative e reative a camada de ruas para tentar novamente.
        </p>
      )}
    </>
  );
}
