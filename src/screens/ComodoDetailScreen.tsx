import React, { useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  CurrencyInput,
  FormField,
  Input,
  formatCurrencyValue,
  parseCurrencyValue,
} from '../components/FormField';
import ModalForm from '../components/ModalForm';
import { colors, radius, spacing } from '../components/theme';
import { useApp } from '../context/AppContext';
import { Comodo, ItemEnxoval } from '../types';
import { uid } from '../utils/uid';

interface FormState {
  descricao: string;
  valorUnitario: string;
  quantidade: string;
  observacao: string;
  comprado: boolean;
}

const EMPTY_FORM: FormState = {
  descricao: '',
  valorUnitario: '',
  quantidade: '1',
  observacao: '',
  comprado: false,
};

function fmt(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function itemTotal(item: ItemEnxoval): number {
  return item.valorUnitario * item.quantidade;
}

interface Props {
  comodo: Comodo;
  onBack: () => void;
  onEdit: () => void;
}

export default function ComodoDetailScreen({ comodo, onBack, onEdit }: Props) {
  const { addItem, updateItem, deleteItem } = useApp();
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<ItemEnxoval | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  const itens = comodo.itens;
  const totalComodo = itens.reduce((sum, i) => sum + itemTotal(i), 0);
  const totalComprado = itens.filter(i => i.comprado).reduce((sum, i) => sum + itemTotal(i), 0);
  const totalPendente = totalComodo - totalComprado;

  function openNew() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalVisible(true);
  }

  function openEdit(item: ItemEnxoval) {
    setEditing(item);
    setForm({
      descricao: item.descricao,
      valorUnitario: formatCurrencyValue(item.valorUnitario),
      quantidade: String(item.quantidade),
      observacao: item.observacao,
      comprado: item.comprado,
    });
    setModalVisible(true);
  }

  async function handleSave() {
    if (!form.descricao.trim()) {
      Alert.alert('Atenção', 'Informe a descrição do item.');
      return;
    }
    const valorUnitario = parseCurrencyValue(form.valorUnitario);
    if (valorUnitario < 0) {
      Alert.alert('Atenção', 'Valor não pode ser negativo.');
      return;
    }
    const item: ItemEnxoval = {
      id: editing?.id ?? uid(),
      comodoId: comodo.id,
      descricao: form.descricao.trim(),
      valorUnitario,
      quantidade: Math.max(1, parseInt(form.quantidade, 10) || 1),
      observacao: form.observacao,
      comprado: form.comprado,
    };
    if (editing) {
      await updateItem(item);
    } else {
      await addItem(item);
    }
    setModalVisible(false);
  }

  function handleDelete(itemId: string) {
    Alert.alert('Excluir', 'Deseja excluir este item?', [
      { text: 'Cancelar' },
      { text: 'Excluir', style: 'destructive', onPress: () => deleteItem(itemId) },
    ]);
  }

  function toggleComprado(item: ItemEnxoval) {
    updateItem({ ...item, comprado: !item.comprado });
  }

  function setField<K extends keyof FormState>(field: K) {
    return (value: FormState[K]) => setForm(f => ({ ...f, [field]: value }));
  }

  const previewTotal =
    form.valorUnitario && form.quantidade
      ? parseCurrencyValue(form.valorUnitario) * (parseInt(form.quantidade, 10) || 1)
      : null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backText}>← Voltar</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerIcon}>{comodo.icone}</Text>
          <Text style={styles.headerTitle}>{comodo.nome}</Text>
        </View>
        <TouchableOpacity onPress={onEdit} style={styles.editBtn}>
          <Text style={styles.editText}>Editar</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.totaisRow}>
        <View style={[styles.totaisCard, { backgroundColor: colors.purpleLight }]}>
          <Text style={[styles.totaisValor, { color: colors.purple }]}>{fmt(totalComodo)}</Text>
          <Text style={styles.totaisLabel}>Total do Cômodo</Text>
        </View>
        <View style={[styles.totaisCard, { backgroundColor: colors.successLight }]}>
          <Text style={[styles.totaisValor, { color: colors.success }]}>{fmt(totalComprado)}</Text>
          <Text style={styles.totaisLabel}>Comprado</Text>
        </View>
        <View style={[styles.totaisCard, { backgroundColor: colors.warningLight }]}>
          <Text style={[styles.totaisValor, { color: colors.warning }]}>{fmt(totalPendente)}</Text>
          <Text style={styles.totaisLabel}>Pendente</Text>
        </View>
      </View>

      <FlatList
        data={itens}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Nenhum item cadastrado.</Text>
            <Text style={styles.emptyHint}>Toque em + para adicionar um item.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.card, item.comprado && styles.cardComprado]}>
            <TouchableOpacity style={styles.cardBody} onPress={() => openEdit(item)}>
              <TouchableOpacity
                style={[styles.checkbox, item.comprado && styles.checkboxOn]}
                onPress={() => toggleComprado(item)}
              >
                {item.comprado && <Text style={styles.checkmark}>✓</Text>}
              </TouchableOpacity>
              <View style={styles.itemInfo}>
                <Text style={[styles.descricao, item.comprado && styles.descricaoComprado]}>
                  {item.descricao}
                </Text>

                {/* Linha de quantidade + preço unitário */}
                <View style={styles.priceRow}>
                  <View style={styles.qtdPill}>
                    <Text style={styles.qtdText}>Qtd {item.quantidade}</Text>
                  </View>

                  {item.valorUnitario > 0 ? (
                    <Text style={styles.unitPrice}>
                      {fmt(item.valorUnitario)}/un
                    </Text>
                  ) : (
                    <View style={styles.aCotarBadge}>
                      <Text style={styles.aCotarText}>A cotar</Text>
                    </View>
                  )}
                </View>

                {/* Total do item */}
                {item.valorUnitario > 0 && (
                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>Total</Text>
                    <Text style={styles.totalValue}>{fmt(itemTotal(item))}</Text>
                  </View>
                )}

                {item.observacao ? (
                  <Text style={styles.obs}>{item.observacao}</Text>
                ) : null}
              </View>
              <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.deleteTouch}>
                <Text style={styles.deleteBtn}>✕</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          </View>
        )}
      />

      <TouchableOpacity style={styles.fab} onPress={openNew}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      <ModalForm
        visible={modalVisible}
        title={editing ? 'Editar Item' : 'Novo Item'}
        onClose={() => setModalVisible(false)}
        onSave={handleSave}
      >
        <FormField label="Descrição">
          <Input
            value={form.descricao}
            onChangeText={setField('descricao')}
            placeholder="Ex: Sofá 3 lugares, Cama box..."
          />
        </FormField>
        <FormField label="Valor Unitário (R$) — opcional">
          <CurrencyInput
            value={form.valorUnitario}
            onChangeValue={setField('valorUnitario')}
            placeholder="Preencher depois"
          />
        </FormField>
        <FormField label="Quantidade">
          <Input
            value={form.quantidade}
            onChangeText={setField('quantidade')}
            keyboardType="numeric"
            placeholder="Ex: 2"
          />
        </FormField>
        {previewTotal !== null && previewTotal > 0 && (
          <View style={styles.previewTotal}>
            <Text style={styles.previewLabel}>Total do item:</Text>
            <Text style={styles.previewValor}>{fmt(previewTotal)}</Text>
          </View>
        )}
        <FormField label="Observação">
          <Input
            value={form.observacao}
            onChangeText={setField('observacao')}
            placeholder="Cor, modelo, loja... (opcional)"
            multiline
            numberOfLines={2}
          />
        </FormField>
        <FormField label="Status">
          <TouchableOpacity
            style={[styles.compradoBtn, form.comprado && styles.compradoBtnOn]}
            onPress={() => setForm(f => ({ ...f, comprado: !f.comprado }))}
          >
            <Text style={styles.compradoBtnText}>
              {form.comprado ? '✓ Comprado' : '⏳ Pendente'}
            </Text>
          </TouchableOpacity>
        </FormField>
      </ModalForm>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { padding: spacing.xs },
  backText: { color: colors.primary, fontWeight: '600', fontSize: 15 },
  headerCenter: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headerIcon: { fontSize: 22 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  editBtn: { padding: spacing.xs },
  editText: { color: colors.primary, fontWeight: '600', fontSize: 14 },
  totaisRow: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md },
  totaisCard: { flex: 1, borderRadius: radius.md, padding: spacing.sm, alignItems: 'center' },
  totaisValor: { fontSize: 13, fontWeight: '700' },
  totaisLabel: { fontSize: 10, color: colors.textSecondary, marginTop: 2, textAlign: 'center' },
  list: { gap: spacing.sm, padding: spacing.md, paddingBottom: 80 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.warningLight,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  cardComprado: { borderLeftColor: colors.success, opacity: 0.8 },
  cardBody: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: spacing.md },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: { backgroundColor: colors.success, borderColor: colors.success },
  checkmark: { color: '#fff', fontSize: 14, fontWeight: '700' },
  itemInfo: { flex: 1 },
  descricao: { fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: 4 },
  descricaoComprado: { textDecorationLine: 'line-through', color: colors.textMuted },

  priceRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  qtdPill: {
    backgroundColor: colors.primaryLight,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  qtdText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  unitPrice: { fontSize: 13, color: colors.textSecondary, fontWeight: '500' },

  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: 3,
  },
  totalLabel: { fontSize: 11, color: colors.textMuted, fontWeight: '600', textTransform: 'uppercase' },
  totalValue: { fontSize: 14, fontWeight: '800', color: colors.purple },

  aCotarBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: colors.warningLight,
  },
  aCotarText: { fontSize: 11, fontWeight: '700', color: colors.warning },
  obs: { fontSize: 11, color: colors.textMuted, marginTop: 4 },
  deleteTouch: { padding: spacing.xs },
  deleteBtn: { color: colors.danger, fontSize: 16, fontWeight: '700' },
  fab: {
    position: 'absolute',
    bottom: spacing.xl,
    right: spacing.xl,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.purple,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: colors.purple,
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  fabText: { color: '#fff', fontSize: 28, lineHeight: 32 },
  empty: { alignItems: 'center', padding: spacing.xl },
  emptyText: { fontSize: 16, color: colors.textSecondary, fontWeight: '600' },
  emptyHint: { fontSize: 13, color: colors.textMuted, marginTop: spacing.xs, textAlign: 'center' },
  previewTotal: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.purpleLight,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  previewLabel: { fontSize: 13, color: colors.textSecondary, fontWeight: '600' },
  previewValor: { fontSize: 16, fontWeight: '800', color: colors.purple },
  compradoBtn: { padding: spacing.md, borderRadius: radius.sm, backgroundColor: colors.border, alignItems: 'center' },
  compradoBtnOn: { backgroundColor: colors.successLight },
  compradoBtnText: { fontWeight: '700', color: colors.text, fontSize: 14 },
});
