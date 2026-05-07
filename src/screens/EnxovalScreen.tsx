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
import SummaryCard from '../components/SummaryCard';
import { colors, radius, spacing } from '../components/theme';
import { useApp } from '../context/AppContext';
import { Comodo } from '../types';
import { uid } from '../utils/uid';
import ComodoDetailScreen from './ComodoDetailScreen';

const COMODO_ICONS = ['🛋️', '🛏️', '🍳', '🚿', '🖥️', '🧹', '🏡', '🏊'];

interface FormState {
  nome: string;
  icone: string;
}

function totalComodo(comodo: Comodo): number {
  return comodo.itens.reduce(
    (sum, i) => sum + i.valorUnitario * i.quantidade,
    0,
  );
}

function fmt(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function EnxovalScreen() {
  const { state, addComodo, updateComodo, deleteComodo } = useApp();
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<Omit<Comodo, 'itens'> | null>(null);
  const [form, setForm] = useState<FormState>({ nome: '', icone: '🛋️' });
  const [selectedComodoId, setSelectedComodoId] = useState<string | null>(null);

  const comodos = state.comodos;
  const totalCotado = comodos.reduce((sum, c) => sum + totalComodo(c), 0);
  const totalItens = comodos.reduce((sum, c) => sum + c.itens.length, 0);
  const itensSemCotacao = comodos.reduce((sum, c) => sum + c.itens.filter(i => i.valorUnitario === 0).length, 0);

  function openNew() {
    setEditing(null);
    setForm({ nome: '', icone: '🛋️' });
    setModalVisible(true);
  }

  function openEdit(comodo: Comodo) {
    setEditing({ id: comodo.id, nome: comodo.nome, icone: comodo.icone });
    setForm({ nome: comodo.nome, icone: comodo.icone });
    setModalVisible(true);
  }

  async function handleSave() {
    if (!form.nome.trim()) {
      Alert.alert('Atenção', 'Informe o nome do cômodo.');
      return;
    }
    const payload = { id: editing?.id ?? uid(), nome: form.nome.trim(), icone: form.icone };
    if (editing) {
      await updateComodo(payload);
    } else {
      await addComodo(payload);
    }
    setModalVisible(false);
  }

  function handleDelete(id: string) {
    Alert.alert('Excluir', 'Excluir cômodo e todos os seus itens?', [
      { text: 'Cancelar' },
      { text: 'Excluir', style: 'destructive', onPress: () => deleteComodo(id) },
    ]);
  }

  if (selectedComodoId) {
    const comodo = comodos.find(c => c.id === selectedComodoId);
    if (!comodo) {
      setSelectedComodoId(null);
      return null;
    }
    return (
      <ComodoDetailScreen
        comodo={comodo}
        onBack={() => setSelectedComodoId(null)}
        onEdit={() => {
          openEdit(comodo);
          setSelectedComodoId(null);
        }}
      />
    );
  }

  return (
    <View style={styles.container}>
      <SummaryCard
        items={[
          { label: 'Total Cotado', value: fmt(totalCotado), bgColor: colors.purpleLight, color: colors.purple },
          { label: 'Itens', value: String(totalItens), bgColor: colors.primaryLight, color: colors.primary },
          { label: 'A cotar', value: String(itensSemCotacao), bgColor: colors.warningLight, color: colors.warning },
          { label: 'Cômodos', value: String(comodos.length), bgColor: colors.successLight, color: colors.success },
        ]}
      />

      <FlatList
        data={comodos}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🏡</Text>
            <Text style={styles.emptyText}>Nenhum cômodo cadastrado.</Text>
            <Text style={styles.emptyHint}>Toque em + para adicionar um cômodo.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const total = totalComodo(item);
          const pct = totalCotado > 0 ? (total / totalCotado) * 100 : 0;
          return (
            <TouchableOpacity style={styles.card} onPress={() => setSelectedComodoId(item.id)}>
              <View style={styles.cardTop}>
                <View style={styles.cardLeft}>
                  <Text style={styles.icon}>{item.icone}</Text>
                  <View>
                    <Text style={styles.nome}>{item.nome}</Text>
                    <Text style={styles.qtdItens}>
                      {item.itens.length} item{item.itens.length !== 1 ? 's' : ''}
                    </Text>
                  </View>
                </View>
                <View style={styles.cardRight}>
                  <Text style={styles.totalComodo}>{fmt(total)}</Text>
                  <Text style={styles.pct}>{pct.toFixed(1)}% do total</Text>
                </View>
              </View>
              <View style={styles.barBg}>
                <View style={[styles.barFill, { width: `${Math.min(pct, 100)}%` }]} />
              </View>
              <View style={styles.cardActions}>
                <TouchableOpacity onPress={() => openEdit(item)} style={styles.actionBtn}>
                  <Text style={styles.actionEdit}>Editar</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.actionBtn}>
                  <Text style={styles.actionDelete}>Excluir</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          );
        }}
      />

      <TouchableOpacity style={styles.fab} onPress={openNew}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      <ModalForm
        visible={modalVisible}
        title={editing ? 'Editar Cômodo' : 'Novo Cômodo'}
        onClose={() => setModalVisible(false)}
        onSave={handleSave}
      >
        <FormField label="Nome do Cômodo">
          <Input
            value={form.nome}
            onChangeText={v => setForm(f => ({ ...f, nome: v }))}
            placeholder="Ex: Sala de Estar, Quarto, Cozinha..."
          />
        </FormField>
        <FormField label="Ícone">
          <View style={styles.iconeRow}>
            {COMODO_ICONS.map(ic => (
              <TouchableOpacity
                key={ic}
                style={[styles.iconeBtn, form.icone === ic && styles.iconeBtnSelected]}
                onPress={() => setForm(f => ({ ...f, icone: ic }))}
              >
                <Text style={styles.iconeEmoji}>{ic}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </FormField>
      </ModalForm>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: spacing.md },
  list: { gap: spacing.sm, paddingBottom: 80 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  cardLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 },
  icon: { fontSize: 28 },
  nome: { fontSize: 16, fontWeight: '700', color: colors.text },
  qtdItens: { fontSize: 12, color: colors.textSecondary, marginTop: 1 },
  cardRight: { alignItems: 'flex-end' },
  totalComodo: { fontSize: 16, fontWeight: '700', color: colors.purple },
  pct: { fontSize: 11, color: colors.textMuted, marginTop: 1 },
  barBg: { height: 4, backgroundColor: colors.border, borderRadius: 2, marginBottom: spacing.sm },
  barFill: { height: 4, backgroundColor: colors.purple, borderRadius: 2 },
  cardActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.md },
  actionBtn: { paddingVertical: spacing.xs },
  actionEdit: { color: colors.primary, fontSize: 13, fontWeight: '600' },
  actionDelete: { color: colors.danger, fontSize: 13, fontWeight: '600' },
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
  emptyIcon: { fontSize: 48, marginBottom: spacing.md },
  emptyText: { fontSize: 16, color: colors.textSecondary, fontWeight: '600' },
  emptyHint: { fontSize: 13, color: colors.textMuted, marginTop: spacing.xs, textAlign: 'center' },
  iconeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  iconeBtn: {
    width: 48,
    height: 48,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
    borderWidth: 2,
    borderColor: colors.border,
  },
  iconeBtnSelected: { borderColor: colors.purple, backgroundColor: colors.purpleLight },
  iconeEmoji: { fontSize: 24 },
});
