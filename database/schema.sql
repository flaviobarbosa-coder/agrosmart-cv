PRAGMA foreign_keys = ON;

CREATE TABLE localities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  municipality TEXT NOT NULL
);

CREATE TABLE crops (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  scientific_name TEXT,
  description TEXT,
  icon TEXT
);

CREATE TABLE cultivation_guides (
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

CREATE TABLE guide_steps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  guide_id INTEGER NOT NULL,
  step_number INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  visual TEXT,
  FOREIGN KEY(guide_id) REFERENCES cultivation_guides(id) ON DELETE CASCADE
);
