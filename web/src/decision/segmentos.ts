import type { DadosInvestRN } from '../services/dados.ts'

export interface Segmento { id: string; nome: string; categoria: string; cnaes: string[] }

// Catálogo curado: códigos CNAE principais presentes na base de outubro/2026.
export const SEGMENTOS: Segmento[] = [
  {
    "id": "restaurantes",
    "nome": "Restaurantes",
    "categoria": "Alimentação",
    "cnaes": [
      "5611201"
    ]
  },
  {
    "id": "lanchonetes",
    "nome": "Lanchonetes e hamburguerias",
    "categoria": "Alimentação",
    "cnaes": [
      "5611203"
    ]
  },
  {
    "id": "bares",
    "nome": "Bares",
    "categoria": "Alimentação",
    "cnaes": [
      "5611204",
      "5611205"
    ]
  },
  {
    "id": "padarias",
    "nome": "Padarias e confeitarias",
    "categoria": "Alimentação",
    "cnaes": [
      "1091102",
      "4721102"
    ]
  },
  {
    "id": "delivery",
    "nome": "Delivery de refeições",
    "categoria": "Alimentação",
    "cnaes": [
      "5620104"
    ]
  },
  {
    "id": "mercados",
    "nome": "Supermercados e mercadinhos",
    "categoria": "Comércio varejista",
    "cnaes": [
      "4711301",
      "4711302",
      "4712100"
    ]
  },
  {
    "id": "roupas",
    "nome": "Lojas de roupas",
    "categoria": "Comércio varejista",
    "cnaes": [
      "4781400"
    ]
  },
  {
    "id": "calcados",
    "nome": "Lojas de calçados",
    "categoria": "Comércio varejista",
    "cnaes": [
      "4782201"
    ]
  },
  {
    "id": "moveis",
    "nome": "Lojas de móveis",
    "categoria": "Comércio varejista",
    "cnaes": [
      "4754701"
    ]
  },
  {
    "id": "informatica",
    "nome": "Lojas de informática",
    "categoria": "Comércio varejista",
    "cnaes": [
      "4751201"
    ]
  },
  {
    "id": "celulares",
    "nome": "Lojas de celulares",
    "categoria": "Comércio varejista",
    "cnaes": [
      "4752100"
    ]
  },
  {
    "id": "cosmeticos",
    "nome": "Lojas de cosméticos",
    "categoria": "Comércio varejista",
    "cnaes": [
      "4772500"
    ]
  },
  {
    "id": "papelarias",
    "nome": "Papelarias",
    "categoria": "Comércio varejista",
    "cnaes": [
      "4761003"
    ]
  },
  {
    "id": "construcao",
    "nome": "Material de construção",
    "categoria": "Comércio varejista",
    "cnaes": [
      "4744001",
      "4744002",
      "4744003",
      "4744004",
      "4744005",
      "4744006",
      "4744099"
    ]
  },
  {
    "id": "academias",
    "nome": "Academias",
    "categoria": "Saúde e bem-estar",
    "cnaes": [
      "9313100"
    ]
  },
  {
    "id": "farmacias",
    "nome": "Farmácias",
    "categoria": "Saúde e bem-estar",
    "cnaes": [
      "4771701",
      "4771702",
      "4771703"
    ]
  },
  {
    "id": "odontologia",
    "nome": "Clínicas odontológicas",
    "categoria": "Saúde e bem-estar",
    "cnaes": [
      "8630504"
    ]
  },
  {
    "id": "fisioterapia",
    "nome": "Clínicas de fisioterapia",
    "categoria": "Saúde e bem-estar",
    "cnaes": [
      "8650004"
    ]
  },
  {
    "id": "medicas",
    "nome": "Clínicas médicas",
    "categoria": "Saúde e bem-estar",
    "cnaes": [
      "8630501",
      "8630502",
      "8630503"
    ]
  },
  {
    "id": "laboratorios",
    "nome": "Laboratórios de análises clínicas",
    "categoria": "Saúde e bem-estar",
    "cnaes": [
      "8640202"
    ]
  },
  {
    "id": "saloes",
    "nome": "Salões de beleza e barbearias",
    "categoria": "Beleza e cuidados pessoais",
    "cnaes": [
      "9602501"
    ]
  },
  {
    "id": "estetica",
    "nome": "Clínicas e serviços de estética",
    "categoria": "Beleza e cuidados pessoais",
    "cnaes": [
      "9602502"
    ]
  },
  {
    "id": "oficinas",
    "nome": "Oficinas mecânicas e elétricas",
    "categoria": "Serviços automotivos",
    "cnaes": [
      "4520001",
      "4520003"
    ]
  },
  {
    "id": "lavagem",
    "nome": "Lava-jatos",
    "categoria": "Serviços automotivos",
    "cnaes": [
      "4520005"
    ]
  },
  {
    "id": "autopecas",
    "nome": "Lojas de autopeças",
    "categoria": "Serviços automotivos",
    "cnaes": [
      "4530703",
      "4530704"
    ]
  },
  {
    "id": "motocicletas",
    "nome": "Oficinas de motocicletas",
    "categoria": "Serviços automotivos",
    "cnaes": [
      "4543900"
    ]
  },
  {
    "id": "postos",
    "nome": "Postos de combustíveis",
    "categoria": "Serviços automotivos",
    "cnaes": [
      "4731800"
    ]
  },
  {
    "id": "petshops",
    "nome": "Pet shops e banho e tosa",
    "categoria": "Animais de estimação",
    "cnaes": [
      "4789004",
      "9609208"
    ]
  },
  {
    "id": "veterinarias",
    "nome": "Clínicas veterinárias",
    "categoria": "Animais de estimação",
    "cnaes": [
      "7500100"
    ]
  },
  {
    "id": "escolas",
    "nome": "Escolas e educação básica",
    "categoria": "Educação",
    "cnaes": [
      "8511200",
      "8512100",
      "8513900",
      "8520100"
    ]
  },
  {
    "id": "cursos",
    "nome": "Cursos técnicos e profissionalizantes",
    "categoria": "Educação",
    "cnaes": [
      "8541400",
      "8599603",
      "8599604"
    ]
  },
  {
    "id": "idiomas",
    "nome": "Escolas de idiomas",
    "categoria": "Educação",
    "cnaes": [
      "8593700"
    ]
  },
  {
    "id": "hoteis",
    "nome": "Hotéis e pousadas",
    "categoria": "Turismo e lazer",
    "cnaes": [
      "5510801"
    ]
  },
  {
    "id": "turismo",
    "nome": "Agências de viagens e turismo",
    "categoria": "Turismo e lazer",
    "cnaes": [
      "7911200",
      "7912100"
    ]
  },
  {
    "id": "festas",
    "nome": "Casas de festas e eventos",
    "categoria": "Turismo e lazer",
    "cnaes": [
      "8230002"
    ]
  },
  {
    "id": "contabilidade",
    "nome": "Escritórios de contabilidade",
    "categoria": "Serviços especializados",
    "cnaes": [
      "6920601"
    ]
  },
  {
    "id": "assistencia",
    "nome": "Assistência técnica de informática",
    "categoria": "Serviços especializados",
    "cnaes": [
      "9511800"
    ]
  },
  {
    "id": "lavanderias",
    "nome": "Lavanderias",
    "categoria": "Serviços especializados",
    "cnaes": [
      "9601701"
    ]
  },
  {
    "id": "refrigeracao",
    "nome": "Serviços de refrigeração e climatização",
    "categoria": "Serviços especializados",
    "cnaes": [
      "4322302"
    ]
  }
]

export const CATEGORIAS = [...new Set(SEGMENTOS.map(s => s.categoria))]

export function dadosDoSegmento(dados: DadosInvestRN, segmento: Segmento): DadosInvestRN {
  const validos = new Set(dados.atividades.map(a => a.cnae_principal))
  const contagem: Record<string, number> = {}
  for (const cnae of new Set(segmento.cnaes)) {
    if (!validos.has(cnae)) throw new Error(`CNAE ausente na base: ${cnae}`)
    for (const [codigo, quantidade] of Object.entries(dados.estabelecimentos[cnae] ?? {})) {
      contagem[codigo] = (contagem[codigo] ?? 0) + quantidade
    }
  }
  // Visão temporária somente para o motor existente; os JSONs originais não mudam.
  return { municipios: dados.municipios, atividades: [{cnae_principal: segmento.id, descricao_cnae: segmento.nome}], estabelecimentos: {[segmento.id]: contagem} }
}
