import GraficoBarras from "./GraficoBarras";

export interface ItemAtividade {
  nome: string;
  quantidade: number;
}

interface GraficoAtividadesProps {
  titulo: string;
  descricao: string;
  dados: ItemAtividade[];
}

export default function GraficoAtividades({
  titulo,
  descricao,
  dados,
}: GraficoAtividadesProps) {
  return (
    <GraficoBarras
      titulo={titulo}
      descricao={`${descricao}. Passe o mouse para ver o nome completo.`}
      fonte="Receita Federal · Outubro de 2026"
      categorias={dados.map((item) => item.nome)}
      series={[
        {
          nome: "Estabelecimentos",
          valores: dados.map((item) => item.quantidade),
        },
      ]}
      horizontal
      altura={360}
    />
  );
}
