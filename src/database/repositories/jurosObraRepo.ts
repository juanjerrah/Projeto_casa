import { JurosObra } from '../../types';
import { getDb } from '../db';

type Row = {
  id: string;
  mes: string;
  valor: number;
  pago: number;
  data_pagamento: string;
  observacao: string;
};

function parseMes(mes: string): number {
  if (!mes) return Infinity;
  const [m, y] = mes.split('/').map(Number);
  return new Date(y, m - 1, 1).getTime();
}

function toModel(row: Row): JurosObra {
  return {
    id: row.id,
    mes: row.mes,
    valor: row.valor,
    pago: row.pago === 1,
    dataPagamento: row.data_pagamento,
    observacao: row.observacao,
  };
}

export async function getAllJurosObra(): Promise<JurosObra[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Row>('SELECT * FROM juros_obra');
  return rows.map(toModel).sort((a, b) => parseMes(a.mes) - parseMes(b.mes));
}

export async function insertJurosObra(j: JurosObra): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO juros_obra (id, mes, valor, pago, data_pagamento, observacao)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [j.id, j.mes, j.valor, j.pago ? 1 : 0, j.dataPagamento, j.observacao],
  );
}

export async function updateJurosObra(j: JurosObra): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE juros_obra SET mes=?, valor=?, pago=?, data_pagamento=?, observacao=? WHERE id=?`,
    [j.mes, j.valor, j.pago ? 1 : 0, j.dataPagamento, j.observacao, j.id],
  );
}

export async function deleteJurosObra(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM juros_obra WHERE id=?', [id]);
}

export async function getConfig(key: string): Promise<string> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_config WHERE key=?', [key],
  );
  return row?.value ?? '';
}

export async function setConfig(key: string, value: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO app_config (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',
    [key, value],
  );
}
