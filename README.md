# InvestRN

**Sistema de Apoio à Decisão para empreendedores do Rio Grande do Norte.**

### [Acesse o InvestRN](https://julio-azevedo.github.io/InvestRN/)

## Sobre o projeto

O InvestRN foi desenvolvido para a disciplina de Sistemas de Apoio à Decisão (DCT2403), com o objetivo de auxiliar empreendedores na escolha de municípios para a abertura de novos negócios.

A plataforma reúne dados econômicos, demográficos e empresariais dos 167 municípios do Rio Grande do Norte, permitindo identificar oportunidades de acordo com o segmento de negócio escolhido e as prioridades de cada usuário.

## Funcionalidades

- **Visão geral:** indicadores estaduais e municipais, gráficos econômicos e acompanhamento do emprego formal.
- **Análise de oportunidades:** seleção de segmentos de negócio, ranking de municípios e mapa interativo.
- **Configuração de prioridades:** personalização dos critérios de decisão utilizando o método AHP.
- **Perfil municipal:** informações socioeconômicas, concorrentes mapeados e sugestões de áreas para pesquisa de mercado, conforme a disponibilidade dos dados geográficos.

## Metodologia

O sistema utiliza o método AHP (Analytic Hierarchy Process) para determinar a importância de seis critérios:

- População;
- Densidade demográfica;
- Renda mediana per capita;
- Concorrência projetada;
- Crescimento populacional;
- Saldo de empregos por mil habitantes.

Os critérios são normalizados e combinados de acordo com os pesos definidos pelo usuário, gerando o Índice de Atratividade Empresarial (IAE), utilizado para classificar os municípios.

## Fontes de dados

- **IBGE:** população, renda, PIB e informações territoriais.
- **Receita Federal:** estabelecimentos ativos e atividades econômicas (CNAE).
- **Novo CAGED:** histórico de empregos formais.
- **Overture Maps e OpenStreetMap:** informações geográficas e pontos comerciais.

Os dados foram coletados, tratados e consolidados utilizando Python, respeitando as datas de referência das bases disponíveis.

## Tecnologias utilizadas

- **React e TypeScript:** desenvolvimento da interface.
- **Vite e Tailwind CSS:** ambiente de desenvolvimento e estilização.
- **Python:** coleta, tratamento e integração dos dados.
- **Apache ECharts:** visualização de gráficos.
- **Leaflet:** mapas interativos.
- **JSON e GeoJSON:** dados e informações geográficas.
- **GitHub Actions e GitHub Pages:** publicação da aplicação.

## Como executar localmente

Com Node.js e Git instalados:

```bash
git clone https://github.com/Julio-Azevedo/InvestRN.git
cd InvestRN/web
npm install
npm run dev
```

## Considerações

O InvestRN auxilia na tomada de decisão, mas não substitui uma pesquisa de mercado ou um estudo de viabilidade financeira. As sugestões dependem da cobertura das bases utilizadas e não garantem o sucesso de um empreendimento.

---

Desenvolvido por [Julio Azevedo](https://github.com/Julio-Azevedo).

Projeto acadêmico — Sistemas de Apoio à Decisão (DCT2403).
