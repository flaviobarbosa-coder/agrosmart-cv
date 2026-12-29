const express = require("express");
const path = require("path");
const fs = require("fs");
const initSqlJs = require("sql.js");

// Aplicação Express responsável por servir o site e disponibilizar a API.
const app = express();
const PORT = process.env.PORT || 3000;
const DB_DIR = path.join(__dirname, "data");
const DB_FILE = path.join(DB_DIR, "agrosmart.sqlite");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

let db;

// Guarda no disco as alterações feitas na base de dados SQLite.
function saveDatabase() {
  const data = db.export();
  fs.writeFileSync(DB_FILE, Buffer.from(data));
}

function rows(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const result = [];
  while (stmt.step()) result.push(stmt.getAsObject());
  stmt.free();
  return result;
}

function one(sql, params = []) {
  return rows(sql, params)[0] || null;
}

/**
 * Prepara a base de dados, cria as tabelas necessárias e inicia o servidor.
 * A base de dados é criada na primeira execução e reutilizada nas seguintes.
 */
async function start() {
  const SQL = await initSqlJs();
  fs.mkdirSync(DB_DIR, { recursive: true });
  if (fs.existsSync(DB_FILE)) {
    db = new SQL.Database(fs.readFileSync(DB_FILE));
  } else {
    db = new SQL.Database();
  }

  db.run(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS localities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      municipality TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS crops (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      scientific_name TEXT,
      description TEXT,
      icon TEXT
    );
    CREATE TABLE IF NOT EXISTS cultivation_guides (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      locality_id INTEGER NOT NULL,
      crop_id INTEGER NOT NULL,
      planting_period TEXT NOT NULL,
      watering TEXT NOT NULL,
      soil_preparation TEXT,
      care TEXT,
      harvest_period TEXT,
      source_note TEXT,
      FOREIGN KEY(locality_id) REFERENCES localities(id),
      FOREIGN KEY(crop_id) REFERENCES crops(id),
      UNIQUE(locality_id, crop_id)
    );
    CREATE TABLE IF NOT EXISTS guide_steps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      guide_id INTEGER NOT NULL,
      step_number INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      visual TEXT,
      FOREIGN KEY(guide_id) REFERENCES cultivation_guides(id) ON DELETE CASCADE
    );
  `);

  // Atualiza nomes antigos sem apagar os guias já guardados.
  // Os IDs das localidades mantêm-se, por isso as ligações aos guias continuam válidas.
  const oldPraia = one("SELECT id FROM localities WHERE name = ?", ["Praia"]);
  if (oldPraia) {
    db.run("UPDATE localities SET name = ?, municipality = ? WHERE id = ?", [
      "Nossa Senhora da Luz", "São Domingos", oldPraia.id
    ]);
  }

  const oldSãoDomingos = one("SELECT id FROM localities WHERE name = ?", ["São Domingos"]);
  if (oldSãoDomingos) {
    db.run("UPDATE localities SET name = ?, municipality = ? WHERE id = ?", [
      "Várzea da Igreja", "São Domingos", oldSãoDomingos.id
    ]);
  }

  // Mantém Rui Vaz no município de São Domingos, caso já exista.
  db.run("UPDATE localities SET municipality = ? WHERE name = ?", ["São Domingos", "Rui Vaz"]);

  const count = one("SELECT COUNT(*) AS total FROM crops").total;
  if (count === 0) {
    db.run("INSERT INTO localities(name, municipality) VALUES (?, ?), (?, ?), (?, ?)",
      ["Várzea da Igreja", "São Domingos", "Rui Vaz", "São Domingos", "Nossa Senhora da Luz", "São Domingos"]);
    db.run("INSERT INTO crops(name, scientific_name, description, icon) VALUES (?, ?, ?, ?), (?, ?, ?, ?), (?, ?, ?, ?)", [
      "Tomate", "Solanum lycopersicum", "Cultura hortícola que necessita de boa exposição solar e acompanhamento regular da água.", "🍅",
      "Milho", "Zea mays", "Cereal importante na agricultura cabo-verdiana, com necessidade de água mais elevada em fases sensíveis.", "🌽",
      "Feijão", "Phaseolus vulgaris", "Leguminosa que pode integrar sistemas de produção diversificados.", "🫘"
    ]);

    const localities = rows("SELECT id, name FROM localities");
    const crops = rows("SELECT id, name FROM crops");
    for (const loc of localities) {
      for (const crop of crops) {
        let period = "A definir com calendário agrícola local";
        let water = "Regar de forma moderada, ajustando a frequência à humidade do solo, à fase da cultura e às condições locais. Evitar encharcamento.";
        let soil = "Preparar o terreno, remover infestantes e garantir boa drenagem.";
        let care = "Observar regularmente as plantas e remover ervas concorrentes.";
        let harvest = "Depende da variedade e das condições de cultivo.";
        if (crop.name === "Tomate") {
          period = "Época fresca / período com disponibilidade de água (validar calendário local)";
          water = "Manter humidade regular no solo, preferindo rega junto à base da planta. Evitar molhar excessivamente as folhas e não deixar o solo encharcado.";
          soil = "Solo solto, fértil e bem drenado; incorporar matéria orgânica bem curtida.";
          care = "Tutorar quando necessário, controlar infestantes e observar folhas e frutos.";
          harvest = "Colher gradualmente quando os frutos atingirem a cor e maturação adequadas.";
        } else if (crop.name === "Milho") {
          period = "Associado ao início das chuvas (confirmar a janela adequada na localidade)";
          water = "Acompanhar a humidade sobretudo no estabelecimento, floração e formação das espigas. Evitar períodos prolongados de falta de água.";
          soil = "Preparar o solo e semear com espaçamento adequado à variedade e ao sistema utilizado.";
          care = "Controlar infestantes no início do desenvolvimento e acompanhar o estado das plantas.";
          harvest = "Colher quando as espigas atingirem a maturidade pretendida.";
        } else {
          period = "Época com humidade disponível; confirmar a variedade e o calendário local";
          water = "Manter humidade suficiente durante a germinação e floração. Regar junto ao solo e evitar encharcamento.";
          soil = "Preferir solo bem drenado e preparar a cama de sementeira sem compactação.";
          care = "Evitar danos nas raízes, controlar infestantes e observar sinais de pragas ou doenças.";
          harvest = "Colher quando as vagens estiverem no ponto adequado ao consumo ou secagem.";
        }
        db.run(`INSERT INTO cultivation_guides
          (locality_id, crop_id, planting_period, watering, soil_preparation, care, harvest_period, source_note)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [loc.id, crop.id, period, water, soil, care, harvest,
           "Conteúdo demonstrativo para a PoC. Validar datas, quantidades e frequência com técnicos agrícolas locais antes de utilização no campo."]);
        const guideId = one("SELECT id FROM cultivation_guides WHERE locality_id = ? AND crop_id = ?", [loc.id, crop.id]).id;
        const steps = [
          ["Preparar", soil, "🧑🏽‍🌾"],
          ["Semear ou transplantar", "Utilizar sementes ou mudas adequadas à variedade e respeitar o espaçamento recomendado localmente.", "🌱"],
          ["Acompanhar a rega", water, "💧"],
          ["Cuidar e observar", care, "🌿"],
          ["Colher", harvest, "🧺"]
        ];
        for (let i = 0; i < steps.length; i++) {
          db.run("INSERT INTO guide_steps(guide_id, step_number, title, description, visual) VALUES (?, ?, ?, ?, ?)",
            [guideId, i + 1, ...steps[i]]);
        }
      }
    }
    saveDatabase();
  } else {
    // Guarda também as alterações de nomes feitas na base de dados já existente.
    saveDatabase();
  }

  // Rotas da API usadas pelo JavaScript do navegador.
  app.get("/api/localities", (req, res) => {
    res.json(rows("SELECT * FROM localities ORDER BY name"));
  });

  // Lista as culturas disponíveis para preencher o formulário.
  app.get("/api/crops", (req, res) => {
    res.json(rows("SELECT * FROM crops ORDER BY id"));
  });

  // Devolve o guia e as respetivas etapas para a localidade e cultura escolhidas.
  app.get("/api/guides", (req, res) => {
    const localityId = Number(req.query.localityId);
    const cropId = Number(req.query.cropId);
    if (!localityId || !cropId) return res.status(400).json({ error: "Seleciona uma localidade e uma cultura." });
    const guide = one(`
      SELECT g.*, l.name AS locality_name, c.name AS crop_name, c.icon, c.scientific_name, c.description
      FROM cultivation_guides g
      JOIN localities l ON l.id = g.locality_id
      JOIN crops c ON c.id = g.crop_id
      WHERE g.locality_id = ? AND g.crop_id = ?`, [localityId, cropId]);
    if (!guide) return res.status(404).json({ error: "Ainda não existe um guia para esta seleção." });
    guide.steps = rows("SELECT step_number, title, description, visual FROM guide_steps WHERE guide_id = ? ORDER BY step_number", [guide.id]);
    res.json(guide);
  });

  // Rota simples para confirmar se o servidor e a base de dados estão ativos.
  app.get("/api/health", (req, res) => res.json({ status: "ok", database: "connected" }));

  app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

  // Inicia o servidor depois de a base de dados estar pronta.
  app.listen(PORT, () => console.log(`AgroSmart disponível em http://localhost:${PORT}`));
}

start().catch(err => {
  console.error("Não foi possível iniciar o AgroSmart:", err);
  process.exit(1);
});
