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
  data_pagamento: string;
  observacao: string;
};

function toModel(row: Row): ParcelaFinanciamento {
  return {
    id: row.id,
    numero: row.numero,
    valor: row.valor,
    amortizacao: row.amortizacao,
    juros: row.juros,
    saldoDevedor: row.saldo_devedor,
    vencimento: row.vencimento,
    pago: row.pago === 1,
    dataPagamento: row.data_pagamento,
    observacao: row.observacao,
  };
}

export async function getAllFinanciamento(): Promise<ParcelaFinanciamento[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Row>('SELECT * FROM financiamento ORDER BY numero ASC');
  return rows.map(toModel);
}

export async function insertFinanciamento(p: ParcelaFinanciamento): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO financiamento
     (id, numero, valor, amortizacao, juros, saldo_devedor, vencimento, pago, data_pagamento, observacao)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      p.id, p.numero, p.valor, p.amortizacao, p.juros, p.saldoDevedor,
      p.vencimento, p.pago ? 1 : 0, p.dataPagamento, p.observacao,
    ],
  );
}

export async function updateFinanciamento(p: ParcelaFinanciamento): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE financiamento
     SET numero=?, valor=?, amortizacao=?, juros=?, saldo_devedor=?, vencimento=?,
         pago=?, data_pagamento=?, observacao=?
     WHERE id=?`,
    [
      p.numero, p.valor, p.amortizacao, p.juros, p.saldoDevedor,
      p.vencimento, p.pago ? 1 : 0, p.dataPagamento, p.observacao, p.id,
    ],
  );
}

export async function deleteFinanciamento(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM financiamento WHERE id=?', [id]);
}
