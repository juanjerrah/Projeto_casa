import { Comodo, ItemEnxoval } from '../../types';
import { getDb } from '../db';

type ComodoRow = { id: string; nome: string; icone: string };
type ItemRow = {
  id: string;
  comodo_id: string;
  descricao: string;
  valor_unitario: number;
  quantidade: number;
  comprado: number;
  observacao: string;
};

function itemToModel(row: ItemRow): ItemEnxoval {
  return {
    id: row.id,
    comodoId: row.comodo_id,
    descricao: row.descricao,
    valorUnitario: row.valor_unitario,
    quantidade: row.quantidade,
    comprado: row.comprado === 1,
    observacao: row.observacao,
  };
}

export async function getAllComodos(): Promise<Comodo[]> {
  const db = await getDb();
  const comodoRows = await db.getAllAsync<ComodoRow>(
    'SELECT * FROM comodos ORDER BY created_at ASC',
  );
  const itemRows = await db.getAllAsync<ItemRow>(
    'SELECT * FROM itens_enxoval ORDER BY created_at ASC',
  );
  return comodoRows.map(c => ({
    id: c.id,
    nome: c.nome,
    icone: c.icone,
    itens: itemRows.filter(i => i.comodo_id === c.id).map(itemToModel),
  }));
}

export async function insertComodo(c: Omit<Comodo, 'itens'>): Promise<void> {
  const db = await getDb();
  await db.runAsync('INSERT INTO comodos (id, nome, icone) VALUES (?, ?, ?)', [
    c.id, c.nome, c.icone,
  ]);
}

export async function updateComodo(c: Omit<Comodo, 'itens'>): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE comodos SET nome=?, icone=? WHERE id=?', [c.nome, c.icone, c.id]);
}

export async function deleteComodo(id: string): Promise<void> {
  const db = await getDb();
  // cascade handles itens_enxoval deletion via FK
  await db.runAsync('DELETE FROM comodos WHERE id=?', [id]);
}

export async function insertItem(item: ItemEnxoval): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO itens_enxoval (id, comodo_id, descricao, valor_unitario, quantidade, comprado, observacao)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      item.id, item.comodoId, item.descricao, item.valorUnitario,
      item.quantidade, item.comprado ? 1 : 0, item.observacao,
    ],
  );
}

export async function updateItem(item: ItemEnxoval): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE itens_enxoval
     SET descricao=?, valor_unitario=?, quantidade=?, comprado=?, observacao=?
     WHERE id=?`,
    [
      item.descricao, item.valorUnitario, item.quantidade,
      item.comprado ? 1 : 0, item.observacao, item.id,
    ],
  );
}

export async function deleteItem(itemId: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM itens_enxoval WHERE id=?', [itemId]);
}
