import React, { useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { FormField, Input } from '../components/FormField';
import ModalForm from '../components/ModalForm';
import { colors, radius, spacing } from '../components/theme';
import { uid, useApp } from '../context/AppContext';

function fmt(value) {
  return Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function itemTotal(item) {
  return Number(item.valorUnitario || 0) * Number(item.quantidade || 1);
}

const EMPTY_FORM = {
  descricao: '',
  valorUnitario: '',
  quantidade: '1',
  observacao: '',
  comprado: false,
};

export default function ComodoDetailScreen({ comodo, onBack, onEdit }) {
  const { dispatch } = useApp();
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const itens = comodo.itens;
  const totalComodo = itens.reduce((sum, i) => sum + itemTotal(i), 0);
  const totalComprado = itens.filter(i => i.comprado).reduce((sum, i) => sum + itemTotal(i), 0);
  const totalPendente = totalComodo - totalComprado;

  function openNew() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalVisible(true);
  }

  function openEdit(item) {
    setEditing(item);
    setForm({
      descricao: item.descricao,
      valorUnitario: String(item.valorUnitario),
      quantidade: String(item.quantidade),
      observacao: item.observacao || '',
      comprado: item.comprado || false,
    });
    setModalVisible(true);
  }

  function handleSave() {
    if (!form.descricao.trim()) {
      Alert.alert('Atenção', 'Informe a descrição do item.');
      return;
    }
    if (!form.valorUnitario || isNaN(Number(form.valorUnitario.replace(',', '.')))) {
      Alert.alert('Atenção', 'Informe um valor unitário válido.');
      return;
    }
    const qty = Number(form.quantidade) || 1;
    const item = {
      id: editing ? editing.id : uid(),
      descricao: form.descricao.trim(),
      valorUnitario: Number(form.valorUnitario.replace(',', '.')),
      quantidade: qty,
      observacao: form.observacao,
      comprado: form.comprado,
    };
    dispatch({
      type: editing ? 'UPDATE_ITEM_COMODO' : 'ADD_ITEM_COMODO',
      payload: { comodoId: comodo.id, item },
    });
    setModalVisible(false);
  }

  function handleDelete(itemId) {
    Alert.alert('Excluir', 'Deseja excluir este item?', [
      { text: 'Cancelar' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => dispatch({ type: 'DELETE_ITEM_COMODO', payload: { comodoId: comodo.id, itemId } }),
      },
    ]);
  }

  function toggleComprado(item) {
    dispatch({
      type: 'UPDATE_ITEM_COMODO',
      payload: { comodoId: comodo.id, item: { ...item, comprado: !item.comprado } },
    });
  }

  function set(field) {
    return value => setForm(f => ({ ...f, [field]: value }));
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backText}>← Voltar</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerIcon}>{comodo.icone || '🛋️'}</Text>
          <Text style={styles.headerTitle}>{comodo.nome}</Text>
        </View>
        <TouchableOpacity onPress={onEdit} style={styles.editBtn}>
          <Text style={styles.editText}>Editar</Text>
        </TouchableOpacity>
      </View>

      {/* Totais do cômodo */}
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
                <View style={styles.itemDetails}>
                  <Text style={styles.detail}>
                    {fmt(item.valorUnitario)} × {item.quantidade}
                  </Text>
                  <Text style={styles.itemTotal}> = {fmt(itemTotal(item))}</Text>
                </View>
                {item.observacao ? <Text style={styles.obs}>{item.observacao}</Text> : null}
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
            onChangeText={set('descricao')}
            placeholder="Ex: Sofá 3 lugares, Cama box..."
          />
        </FormField>

        <FormField label="Valor Unitário (R$)">
          <Input
            value={form.valorUnitario}
            onChangeText={set('valorUnitario')}
            keyboardType="decimal-pad"
            placeholder="Ex: 1500"
          />
        </FormField>

        <FormField label="Quantidade">
          <Input
            value={form.quantidade}
            onChangeText={set('quantidade')}
            keyboardType="numeric"
            placeholder="Ex: 2"
          />
        </FormField>

        {form.valorUnitario && form.quantidade ? (
          <View style={styles.previewTotal}>
            <Text style={styles.previewLabel}>Total do item:</Text>
            <Text style={styles.previewValor}>
              {fmt(Number(form.valorUnitario.replace(',', '.') || 0) * Number(form.quantidade || 1))}
            </Text>
          </View>
        ) : null}

        <FormField label="Observação">
          <Input
            value={form.observacao}
            onChangeText={set('observacao')}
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
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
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
  backBtn: {
    padding: spacing.xs,
  },
  backText: {
    color: colors.primary,
    fontWeight: '600',
    fontSize: 15,
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  headerIcon: {
    fontSize: 22,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  editBtn: {
    padding: spacing.xs,
  },
  editText: {
    color: colors.primary,
    fontWeight: '600',
    fontSize: 14,
  },
  totaisRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
  },
  totaisCard: {
    flex: 1,
    borderRadius: radius.md,
    padding: spacing.sm,
    alignItems: 'center',
  },
  totaisValor: {
    fontSize: 13,
    fontWeight: '700',
  },
  totaisLabel: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 2,
    textAlign: 'center',
  },
  list: {
    gap: spacing.sm,
    padding: spacing.md,
    paddingBottom: 80,
  },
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
  cardComprado: {
    borderLeftColor: colors.success,
    opacity: 0.8,
  },
  cardBody: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  checkmark: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  itemInfo: {
    flex: 1,
  },
  descricao: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  descricaoComprado: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
  },
  itemDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  detail: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  itemTotal: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.purple,
  },
  obs: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  deleteTouch: {
    padding: spacing.xs,
  },
  deleteBtn: {
    color: colors.danger,
    fontSize: 16,
    fontWeight: '700',
  },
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
  fabText: {
    color: '#fff',
    fontSize: 28,
    lineHeight: 32,
  },
  empty: {
    alignItems: 'center',
    padding: spacing.xl,
  },
  emptyText: {
    fontSize: 16,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  emptyHint: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  previewTotal: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.purpleLight,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  previewLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  previewValor: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.purple,
  },
  compradoBtn: {
    padding: spacing.md,
    borderRadius: radius.sm,
    backgroundColor: colors.border,
    alignItems: 'center',
  },
  compradoBtnOn: {
    backgroundColor: colors.successLight,
  },
  compradoBtnText: {
    fontWeight: '700',
    color: colors.text,
    fontSize: 14,
  },
});
