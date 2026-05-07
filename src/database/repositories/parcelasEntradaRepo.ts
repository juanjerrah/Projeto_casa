import { ParcelaEntrada } from '../../types';
import { getDb } from '../db';

type Row = {
  id: string;
  numero: number;
  valor: number;
  vencimento: string;
  pago: number;
  data_pagamento: string;
  observacao: string;
};

function parseVenc(v: string): number {
  if (!v) return Infinity;
  const [d, m, y] = v.split('/').map(Number);
  return new Date(y, m - 1, d).getTime();
}

function toModel(row: Row): ParcelaEntrada {
  return {
    id: row.id,
    numero: row.numero,
    valor: row.valor,
    vencimento: row.vencimento,
    pago: row.pago === 1,
    dataPagamento: row.data_pagamento,
    observacao: row.observacao,
  };
}

export async function getAllParcelasEntrada(): Promise<ParcelaEntrada[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Row>('SELECT * FROM parcelas_entrada');
  return rows.map(toModel).sort((a, b) => parseVenc(a.vencimento) - parseVenc(b.vencimento));
}

export async function insertParcelaEntrada(p: ParcelaEntrada): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO parcelas_entrada (id, numero, valor, vencimento, pago, data_pagamento, observacao)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [p.id, p.numero, p.valor, p.vencimento, p.pago ? 1 : 0, p.dataPagamento, p.observacao],
  );
}

export async function updateParcelaEntrada(p: ParcelaEntrada): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE parcelas_entrada
     SET numero=?, valor=?, vencimento=?, pago=?, data_pagamento=?, observacao=?
     WHERE id=?`,
    [p.numero, p.valor, p.vencimento, p.pago ? 1 : 0, p.dataPagamento, p.observacao, p.id],
  );
}

export async function deleteParcelaEntrada(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM parcelas_entrada WHERE id=?', [id]);
}
