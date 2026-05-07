import * as SQLite from 'expo-sqlite';

let _db: SQLite.SQLiteDatabase | null = null;

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (_db) return _db;
  _db = await SQLite.openDatabaseAsync('projeto_casa.db');
  await _db.execAsync('PRAGMA journal_mode = WAL;');
  await _db.execAsync('PRAGMA foreign_keys = ON;');
  return _db;
}

export async function initSchema(): Promise<void> {
  const db = await getDb();
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS parcelas_entrada (
      id TEXT PRIMARY KEY NOT NULL,
      numero INTEGER NOT NULL,
      valor REAL NOT NULL,
      vencimento TEXT NOT NULL DEFAULT '',
      pago INTEGER NOT NULL DEFAULT 0,
      data_pagamento TEXT NOT NULL DEFAULT '',
      observacao TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS financiamento (
      id TEXT PRIMARY KEY NOT NULL,
      numero INTEGER NOT NULL,
      valor REAL NOT NULL,
      amortizacao REAL NOT NULL DEFAULT 0,
      juros REAL NOT NULL DEFAULT 0,
      saldo_devedor REAL NOT NULL DEFAULT 0,
      vencimento TEXT NOT NULL DEFAULT '',
      pago INTEGER NOT NULL DEFAULT 0,
      data_pagamento TEXT NOT NULL DEFAULT '',
      observacao TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS comodos (
      id TEXT PRIMARY KEY NOT NULL,
      nome TEXT NOT NULL,
      icone TEXT NOT NULL DEFAULT '🛋️',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS juros_obra (
      id TEXT PRIMARY KEY NOT NULL,
      mes TEXT NOT NULL,
      valor REAL NOT NULL DEFAULT 0,
      pago INTEGER NOT NULL DEFAULT 0,
      data_pagamento TEXT NOT NULL DEFAULT '',
      observacao TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS app_config (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS itens_enxoval (
      id TEXT PRIMARY KEY NOT NULL,
      comodo_id TEXT NOT NULL REFERENCES comodos(id) ON DELETE CASCADE,
      descricao TEXT NOT NULL,
      valor_unitario REAL NOT NULL,
      quantidade INTEGER NOT NULL DEFAULT 1,
      comprado INTEGER NOT NULL DEFAULT 0,
      observacao TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Migrations — adiciona coluna apenas se não existir
  const cols = await db.getAllAsync<{ name: string }>(
    "SELECT name FROM pragma_table_info('financiamento')",
  );
  const hasAmortizada = cols.some(c => c.name === 'amortizada');
  if (!hasAmortizada) {
    await db.execAsync(
      'ALTER TABLE financiamento ADD COLUMN amortizada INTEGER NOT NULL DEFAULT 0',
    );
  }
}
