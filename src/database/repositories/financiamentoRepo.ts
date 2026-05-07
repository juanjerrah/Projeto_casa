import { ParcelaFinanciamento } from '../../types';
import { getDb } from '../db';

type Row = {
  id: string;
  numero: number;
  valor: number;
  amortizacao: number;
  juros: number;
  saldo_devedor: number;
  vencimento: string;
  pago: number;
  amortizada: number;
  data_pagamento: string;
  observacao: string;
};

function parseVenc(v: string): number {
  if (!v) return Infinity;
  const [d, m, y] = v.split('/').map(Number);
  return new Date(y, m - 1, d).getTime();
}

function toModel(row: Row): ParcelaFinanciamento {
  return {
    id: row.id,
    numero: row.numero,
    valor: row.valor,
    amortizacao: row.amortizacao,
    juros: row.juros,
    saldoDevedor: row.saldo_devedor,
    vencimento: row.vencimento,
    pago: Boolean(row.pago),
    amortizada: Boolean(row.amortizada),
    dataPagamento: row.data_pagamento,
    observacao: row.observacao,
  };
}

const SELECT_COLS =
  'id, numero, valor, amortizacao, juros, saldo_devedor, vencimento, pago, amortizada, data_pagamento, observacao';

export async function getAllFinanciamento(): Promise<ParcelaFinanciamento[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Row>(`SELECT ${SELECT_COLS} FROM financiamento`);
  return rows.map(toModel).sort((a, b) => parseVenc(a.vencimento) - parseVenc(b.vencimento));
}

export async function insertFinanciamento(p: ParcelaFinanciamento): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO financiamento
     (id, numero, valor, amortizacao, juros, saldo_devedor, vencimento, pago, amortizada, data_pagamento, observacao)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      p.id, p.numero, p.valor, p.amortizacao, p.juros, p.saldoDevedor,
      p.vencimento, p.pago ? 1 : 0, p.amortizada ? 1 : 0, p.dataPagamento, p.observacao,
    ],
  );
}

export async function updateFinanciamento(p: ParcelaFinanciamento): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE financiamento
     SET numero=?, valor=?, amortizacao=?, juros=?, saldo_devedor=?, vencimento=?,
         pago=?, amortizada=?, data_pagamento=?, observacao=?
     WHERE id=?`,
    [
      p.numero, p.valor, p.amortizacao, p.juros, p.saldoDevedor,
      p.vencimento, p.pago ? 1 : 0, p.amortizada ? 1 : 0, p.dataPagamento, p.observacao, p.id,
    ],
  );
}

export async function deleteFinanciamento(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM financiamento WHERE id=?', [id]);
}
