# AgroSmart CV

Prova de conceito académica para apresentar informação de apoio ao cultivo em São Domingos, Santiago.

## Requisitos
- Node.js instalado
- Ligação à internet na primeira instalação das dependências

## Como executar
1. Abre esta pasta no VS Code.
2. Abre o terminal dentro da pasta do projeto.
3. Executa `npm install`.
4. Executa `npm start`.
5. Abre `http://localhost:3000` no navegador.

## O que está incluído
- Página inicial com vídeo aéreo de São Domingos.
- Consulta de guias por localidade e cultura.
- Localidades: Várzea da Igreja, Rui Vaz e Nossa Senhora da Luz (São Domingos).
- Biblioteca com vídeos educativos sobre tomate, milho e feijão.
- Layout adaptado a computadores, tablets e telemóveis.

## Estrutura principal
- `server.js`: servidor Express, API e preparação da base de dados.
- `database/schema.sql`: estrutura de referência da base de dados.
- `public/index.html`: conteúdo e organização das secções.
- `public/styles.css`: apresentação visual e regras responsivas.
- `public/app.js`: interações do formulário e apresentação dos guias.
- `public/videos/`: vídeos locais usados no site.

## Nota sobre os conteúdos agrícolas
Os guias existentes são conteúdos demonstrativos da prova de conceito. Os vídeos do YouTube são materiais externos de apoio e não substituem recomendações de técnicos agrícolas que conheçam as condições locais.
