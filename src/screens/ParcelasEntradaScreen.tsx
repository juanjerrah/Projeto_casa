import React, { useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { FormField, Input, ToggleSwitch } from '../components/FormField';
import ModalForm from '../components/ModalForm';
import SummaryCard from '../components/SummaryCard';
import { colors, radius, spacing } from '../components/theme';
import { useApp } from '../context/AppContext';
import { ParcelaEntrada } from '../types';
import { uid } from '../utils/uid';

interface FormState {
  numero: string;
  valor: string;
  vencimento: string;
  pago: boolean;
  dataPagamento: string;
  observacao: string;
}

const EMPTY_FORM: FormState = {
  numero: '',
  valor: '',
  vencimento: '',
  pago: false,
  dataPagamento: '',
  observacao: '',
};

function fmt(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function ParcelasEntradaScreen() {
  const { state, addParcelaEntrada, updateParcelaEntrada, deleteParcelaEntrada } = useApp();
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<ParcelaEntrada | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  const parcelas = state.parcelasEntrada;
  const total = parcelas.reduce((sum, p) => sum + p.valor, 0);
  const pagas = parcelas.filter(p => p.pago);
  const totalPago = pagas.reduce((sum, p) => sum + p.valor, 0);
  const totalPendente = total - totalPago;

  function openNew() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, numero: String(parcelas.length + 1) });
    setModalVisible(true);
  }

  function openEdit(parcela: ParcelaEntrada) {
    setEditing(parcela);
    setForm({
      numero: String(parcela.numero),
      valor: String(parcela.valor),
      vencimento: parcela.vencimento,
      pago: parcela.pago,
      dataPagamento: parcela.dataPagamento,
      observacao: parcela.observacao,
    });
    setModalVisible(true);
  }

  async function handleSave() {
    const valorNum = parseFloat(form.valor.replace(',', '.'));
    if (isNaN(valorNum) || valorNum <= 0) {
      Alert.alert('Atenção', 'Informe um valor válido.');
      return;
    }
    const payload: ParcelaEntrada = {
      id: editing?.id ?? uid(),
      numero: Number(form.numero) || parcelas.length + 1,
      valor: valorNum,
      vencimento: form.vencimento,
      pago: form.pago,
      dataPagamento: form.pago ? form.dataPagamento : '',
      observacao: form.observacao,
    };
    if (editing) {
      await updateParcelaEntrada(payload);
    } else {
      await addParcelaEntrada(payload);
    }
    setModalVisible(false);
  }

  function handleDelete(id: string) {
    Alert.alert('Excluir', 'Deseja excluir esta parcela?', [
      { text: 'Cancelar' },
      { text: 'Excluir', style: 'destructive', onPress: () => deleteParcelaEntrada(id) },
    ]);
  }

  function togglePago(parcela: ParcelaEntrada) {
    updateParcelaEntrada({
      ...parcela,
      pago: !parcela.pago,
      dataPagamento: !parcela.pago ? new Date().toLocaleDateString('pt-BR') : '',
    });
  }

  function setField<K extends keyof FormState>(field: K) {
    return (value: FormState[K]) => setForm(f => ({ ...f, [field]: value }));
  }

  return (
    <View style={styles.container}>
      <SummaryCard
        items={[
          { label: 'Total', value: fmt(total), bgColor: colors.primaryLight, color: colors.primary },
          { label: 'Pago', value: fmt(totalPago), bgColor: colors.successLight, color: colors.success },
          { label: 'Pendente', value: fmt(totalPendente), bgColor: colors.dangerLight, color: colors.danger },
          { label: 'Parcelas', value: `${pagas.length}/${parcelas.length}`, bgColor: colors.warningLight, color: colors.warning },
        ]}
      />

      <FlatList
        data={parcelas}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Nenhuma parcela cadastrada.</Text>
            <Text style={styles.emptyHint}>Toque em + para adicionar.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.card, item.pago && styles.cardPago]}>
            <TouchableOpacity style={styles.cardBody} onPress={() => openEdit(item)}>
              <View style={styles.cardLeft}>
                <View style={[styles.badge, item.pago ? styles.badgePago : styles.badgePendente]}>
                  <Text style={styles.badgeText}>{String(item.numero).padStart(2, '0')}</Text>
                </View>
                <View>
                  <Text style={styles.valor}>{fmt(item.valor)}</Text>
                  {item.vencimento ? (
                    <Text style={styles.vencimento}>Venc: {item.vencimento}</Text>
                  ) : null}
                  {item.pago && item.dataPagamento ? (
                    <Text style={styles.dataPago}>Pago em: {item.dataPagamento}</Text>
                  ) : null}
                  {item.observacao ? <Text style={styles.obs}>{item.observacao}</Text> : null}
                </View>
              </View>
              <View style={styles.cardActions}>
                <TouchableOpacity onPress={() => togglePago(item)} style={styles.statusBtn}>
                  <Text style={[styles.statusBtnText, item.pago ? styles.statusPago : styles.statusPendente]}>
                    {item.pago ? 'Pago' : 'Pendente'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDelete(item.id)}>
                  <Text style={styles.deleteBtn}>✕</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </View>
        )}
      />

      <TouchableOpacity style={styles.fab} onPress={openNew}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      <ModalForm
        visible={modalVisible}
        title={editing ? 'Editar Parcela' : 'Nova Parcela'}
        onClose={() => setModalVisible(false)}
        onSave={handleSave}
      >
        <FormField label="Nº da Parcela">
          <Input
            value={form.numero}
            onChangeText={setField('numero')}
            keyboardType="numeric"
            placeholder="Ex: 1"
          />
        </FormField>
        <FormField label="Valor (R$)">
          <Input
            value={form.valor}
            onChangeText={setField('valor')}
            keyboardType="decimal-pad"
            placeholder="Ex: 5000"
          />
        </FormField>
        <FormField label="Data de Vencimento">
          <Input
            value={form.vencimento}
            onChangeText={setField('vencimento')}
            placeholder="DD/MM/AAAA"
          />
        </FormField>
        <FormField label="Status">
          <ToggleSwitch
            value={form.pago}
            onToggle={() => setForm(f => ({ ...f, pago: !f.pago }))}
            labelOn="Pago"
            labelOff="Pendente"
          />
        </FormField>
        {form.pago && (
          <FormField label="Data do Pagamento">
            <Input
              value={form.dataPagamento}
              onChangeText={setField('dataPagamento')}
              placeholder="DD/MM/AAAA"
            />
          </FormField>
        )}
        <FormField label="Observação">
          <Input
            value={form.observacao}
            onChangeText={setField('observacao')}
            placeholder="Opcional"
            multiline
            numberOfLines={2}
          />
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
    borderLeftWidth: 4,
    borderLeftColor: colors.warning,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  cardPago: { borderLeftColor: colors.success, opacity: 0.85 },
  cardBody: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  cardLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  badge: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  badgePago: { backgroundColor: colors.successLight },
  badgePendente: { backgroundColor: colors.warningLight },
  badgeText: { fontWeight: '700', fontSize: 13, color: colors.text },
  valor: { fontSize: 16, fontWeight: '700', color: colors.text },
  vencimento: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  dataPago: { fontSize: 12, color: colors.success, marginTop: 1 },
  obs: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  cardActions: { alignItems: 'flex-end', gap: spacing.sm },
  statusBtn: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.sm },
  statusBtnText: { fontSize: 12, fontWeight: '700' },
  statusPago: { color: colors.success },
  statusPendente: { color: colors.warning },
  deleteBtn: { color: colors.danger, fontSize: 16, fontWeight: '700' },
  fab: {
    position: 'absolute',
    bottom: spacing.xl,
    right: spacing.xl,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: colors.primary,
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  fabText: { color: '#fff', fontSize: 28, lineHeight: 32 },
  empty: { alignItems: 'center', padding: spacing.xl },
  emptyText: { fontSize: 16, color: colors.textSecondary, fontWeight: '600' },
  emptyHint: { fontSize: 13, color: colors.textMuted, marginTop: spacing.xs },
});
