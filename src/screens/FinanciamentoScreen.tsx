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
import { ParcelaFinanciamento } from '../types';
import { uid } from '../utils/uid';

interface FormState {
  numero: string;
  valor: string;
  amortizacao: string;
  juros: string;
  saldoDevedor: string;
  vencimento: string;
  pago: boolean;
  dataPagamento: string;
  observacao: string;
}

const EMPTY_FORM: FormState = {
  numero: '',
  valor: '',
  amortizacao: '',
  juros: '',
  saldoDevedor: '',
  vencimento: '',
  pago: false,
  dataPagamento: '',
  observacao: '',
};

function fmt(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function parseNum(s: string): number {
  return parseFloat(s.replace(',', '.')) || 0;
}

export default function FinanciamentoScreen() {
  const { state, addParcelaFinanciamento, updateParcelaFinanciamento, deleteParcelaFinanciamento } = useApp();
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<ParcelaFinanciamento | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  const parcelas = state.financiamento;
  const pagas = parcelas.filter(p => p.pago);
  const totalPago = pagas.reduce((sum, p) => sum + p.valor, 0);
  const pendentes = parcelas.filter(p => !p.pago);
  const proximaParcela = pendentes[0] ?? null;
  const saldoAtual = proximaParcela?.saldoDevedor ?? 0;

  function openNew() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, numero: String(parcelas.length + 1) });
    setModalVisible(true);
  }

  function openEdit(p: ParcelaFinanciamento) {
    setEditing(p);
    setForm({
      numero: String(p.numero),
      valor: String(p.valor),
      amortizacao: p.amortizacao ? String(p.amortizacao) : '',
      juros: p.juros ? String(p.juros) : '',
      saldoDevedor: p.saldoDevedor ? String(p.saldoDevedor) : '',
      vencimento: p.vencimento,
      pago: p.pago,
      dataPagamento: p.dataPagamento,
      observacao: p.observacao,
    });
    setModalVisible(true);
  }

  async function handleSave() {
    const valor = parseFloat(form.valor.replace(',', '.'));
    if (isNaN(valor) || valor <= 0) {
      Alert.alert('Atenção', 'Informe um valor válido.');
      return;
    }
    const payload: ParcelaFinanciamento = {
      id: editing?.id ?? uid(),
      numero: Number(form.numero) || parcelas.length + 1,
      valor,
      amortizacao: parseNum(form.amortizacao),
      juros: parseNum(form.juros),
      saldoDevedor: parseNum(form.saldoDevedor),
      vencimento: form.vencimento,
      pago: form.pago,
      dataPagamento: form.pago ? form.dataPagamento : '',
      observacao: form.observacao,
    };
    if (editing) {
      await updateParcelaFinanciamento(payload);
    } else {
      await addParcelaFinanciamento(payload);
    }
    setModalVisible(false);
  }

  function handleDelete(id: string) {
    Alert.alert('Excluir', 'Deseja excluir esta parcela?', [
      { text: 'Cancelar' },
      { text: 'Excluir', style: 'destructive', onPress: () => deleteParcelaFinanciamento(id) },
    ]);
  }

  function togglePago(p: ParcelaFinanciamento) {
    updateParcelaFinanciamento({
      ...p,
      pago: !p.pago,
      dataPagamento: !p.pago ? new Date().toLocaleDateString('pt-BR') : '',
    });
  }

  function setField<K extends keyof FormState>(field: K) {
    return (value: FormState[K]) => setForm(f => ({ ...f, [field]: value }));
  }

  return (
    <View style={styles.container}>
      <SummaryCard
        items={[
          { label: 'Total Pago', value: fmt(totalPago), bgColor: colors.successLight, color: colors.success },
          { label: 'Saldo Devedor', value: fmt(saldoAtual), bgColor: colors.dangerLight, color: colors.danger },
          { label: 'Pagas', value: `${pagas.length}/${parcelas.length}`, bgColor: colors.primaryLight, color: colors.primary },
          { label: 'Restantes', value: String(pendentes.length), bgColor: colors.warningLight, color: colors.warning },
        ]}
      />

      {proximaParcela && (
        <View style={styles.proximaCard}>
          <Text style={styles.proximaLabel}>Próxima parcela</Text>
          <Text style={styles.proximaValor}>{fmt(proximaParcela.valor)}</Text>
          {proximaParcela.vencimento ? (
            <Text style={styles.proximaVenc}>Venc: {proximaParcela.vencimento}</Text>
          ) : null}
        </View>
      )}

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
                  <Text style={styles.badgeText}>{String(item.numero).padStart(3, '0')}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.valor}>{fmt(item.valor)}</Text>
                  <View style={styles.detailRow}>
                    {item.amortizacao > 0 && (
                      <Text style={styles.detail}>Amort: {fmt(item.amortizacao)}</Text>
                    )}
                    {item.juros > 0 && (
                      <Text style={styles.detail}>Juros: {fmt(item.juros)}</Text>
                    )}
                  </View>
                  {item.saldoDevedor > 0 && (
                    <Text style={styles.saldo}>Saldo: {fmt(item.saldoDevedor)}</Text>
                  )}
                  {item.vencimento ? (
                    <Text style={styles.vencimento}>Venc: {item.vencimento}</Text>
                  ) : null}
                  {item.pago && item.dataPagamento ? (
                    <Text style={styles.dataPago}>Pago em: {item.dataPagamento}</Text>
                  ) : null}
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
          <Input value={form.numero} onChangeText={setField('numero')} keyboardType="numeric" placeholder="Ex: 1" />
        </FormField>
        <FormField label="Valor Total da Parcela (R$)">
          <Input value={form.valor} onChangeText={setField('valor')} keyboardType="decimal-pad" placeholder="Ex: 1200" />
        </FormField>
        <FormField label="Amortização (R$) — opcional">
          <Input value={form.amortizacao} onChangeText={setField('amortizacao')} keyboardType="decimal-pad" placeholder="Ex: 800" />
        </FormField>
        <FormField label="Juros (R$) — opcional">
          <Input value={form.juros} onChangeText={setField('juros')} keyboardType="decimal-pad" placeholder="Ex: 400" />
        </FormField>
        <FormField label="Saldo Devedor após pagamento (R$) — opcional">
          <Input value={form.saldoDevedor} onChangeText={setField('saldoDevedor')} keyboardType="decimal-pad" placeholder="Ex: 250000" />
        </FormField>
        <FormField label="Data de Vencimento">
          <Input value={form.vencimento} onChangeText={setField('vencimento')} placeholder="DD/MM/AAAA" />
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
            <Input value={form.dataPagamento} onChangeText={setField('dataPagamento')} placeholder="DD/MM/AAAA" />
          </FormField>
        )}
        <FormField label="Observação">
          <Input value={form.observacao} onChangeText={setField('observacao')} placeholder="Opcional" multiline numberOfLines={2} />
        </FormField>
      </ModalForm>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: spacing.md },
  proximaCard: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  proximaLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '600', textTransform: 'uppercase' },
  proximaValor: { color: '#fff', fontSize: 22, fontWeight: '800', marginTop: 2 },
  proximaVenc: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 2 },
  list: { gap: spacing.sm, paddingBottom: 80 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  cardPago: { borderLeftColor: colors.success, opacity: 0.8 },
  cardBody: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: spacing.md },
  cardLeft: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  badge: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  badgePago: { backgroundColor: colors.successLight },
  badgePendente: { backgroundColor: colors.primaryLight },
  badgeText: { fontWeight: '700', fontSize: 11, color: colors.text },
  valor: { fontSize: 16, fontWeight: '700', color: colors.text },
  detailRow: { flexDirection: 'row', gap: spacing.sm, marginTop: 2 },
  detail: { fontSize: 11, color: colors.textSecondary },
  saldo: { fontSize: 12, color: colors.danger, marginTop: 2, fontWeight: '600' },
  vencimento: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  dataPago: { fontSize: 12, color: colors.success, marginTop: 1 },
  cardActions: { alignItems: 'flex-end', gap: spacing.sm },
  statusBtn: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.sm },
  statusBtnText: { fontSize: 12, fontWeight: '700' },
  statusPago: { color: colors.success },
  statusPendente: { color: colors.primary },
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
