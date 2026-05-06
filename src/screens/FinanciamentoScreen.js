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
import { uid, useApp } from '../context/AppContext';

const EMPTY_FORM = {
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

function fmt(value) {
  return Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function FinanciamentoScreen() {
  const { state, dispatch } = useApp();
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const parcelas = [...state.financiamento].sort((a, b) => a.numero - b.numero);

  const total = parcelas.reduce((sum, p) => sum + Number(p.valor || 0), 0);
  const pagas = parcelas.filter(p => p.pago);
  const totalPago = pagas.reduce((sum, p) => sum + Number(p.valor || 0), 0);
  const pendentes = parcelas.filter(p => !p.pago);
  const proximaParcela = pendentes.length > 0 ? pendentes[0] : null;
  const saldoAtual = proximaParcela ? Number(proximaParcela.saldoDevedor || 0) : 0;

  function openNew() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, numero: String(parcelas.length + 1) });
    setModalVisible(true);
  }

  function openEdit(parcela) {
    setEditing(parcela);
    setForm({
      numero: String(parcela.numero),
      valor: String(parcela.valor),
      amortizacao: String(parcela.amortizacao || ''),
      juros: String(parcela.juros || ''),
      saldoDevedor: String(parcela.saldoDevedor || ''),
      vencimento: parcela.vencimento,
      pago: parcela.pago,
      dataPagamento: parcela.dataPagamento || '',
      observacao: parcela.observacao || '',
    });
    setModalVisible(true);
  }

  function handleSave() {
    if (!form.valor || isNaN(Number(form.valor.replace(',', '.')))) {
      Alert.alert('Atenção', 'Informe um valor válido.');
      return;
    }
    const payload = {
      id: editing ? editing.id : uid(),
      numero: Number(form.numero) || parcelas.length + 1,
      valor: Number(form.valor.replace(',', '.')),
      amortizacao: form.amortizacao ? Number(form.amortizacao.replace(',', '.')) : 0,
      juros: form.juros ? Number(form.juros.replace(',', '.')) : 0,
      saldoDevedor: form.saldoDevedor ? Number(form.saldoDevedor.replace(',', '.')) : 0,
      vencimento: form.vencimento,
      pago: form.pago,
      dataPagamento: form.pago ? form.dataPagamento : '',
      observacao: form.observacao,
    };
    dispatch({
      type: editing ? 'UPDATE_PARCELA_FINANCIAMENTO' : 'ADD_PARCELA_FINANCIAMENTO',
      payload,
    });
    setModalVisible(false);
  }

  function handleDelete(id) {
    Alert.alert('Excluir', 'Deseja excluir esta parcela?', [
      { text: 'Cancelar' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => dispatch({ type: 'DELETE_PARCELA_FINANCIAMENTO', payload: id }),
      },
    ]);
  }

  function togglePago(parcela) {
    dispatch({
      type: 'UPDATE_PARCELA_FINANCIAMENTO',
      payload: {
        ...parcela,
        pago: !parcela.pago,
        dataPagamento: !parcela.pago ? new Date().toLocaleDateString('pt-BR') : '',
      },
    });
  }

  function set(field) {
    return value => setForm(f => ({ ...f, [field]: value }));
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
          <Input value={form.numero} onChangeText={set('numero')} keyboardType="numeric" placeholder="Ex: 1" />
        </FormField>

        <FormField label="Valor Total da Parcela (R$)">
          <Input value={form.valor} onChangeText={set('valor')} keyboardType="decimal-pad" placeholder="Ex: 1200" />
        </FormField>

        <FormField label="Amortização (R$) — opcional">
          <Input value={form.amortizacao} onChangeText={set('amortizacao')} keyboardType="decimal-pad" placeholder="Ex: 800" />
        </FormField>

        <FormField label="Juros (R$) — opcional">
          <Input value={form.juros} onChangeText={set('juros')} keyboardType="decimal-pad" placeholder="Ex: 400" />
        </FormField>

        <FormField label="Saldo Devedor após pagamento (R$) — opcional">
          <Input value={form.saldoDevedor} onChangeText={set('saldoDevedor')} keyboardType="decimal-pad" placeholder="Ex: 250000" />
        </FormField>

        <FormField label="Data de Vencimento">
          <Input value={form.vencimento} onChangeText={set('vencimento')} placeholder="DD/MM/AAAA" />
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
            <Input value={form.dataPagamento} onChangeText={set('dataPagamento')} placeholder="DD/MM/AAAA" />
          </FormField>
        )}

        <FormField label="Observação">
          <Input value={form.observacao} onChangeText={set('observacao')} placeholder="Opcional" multiline numberOfLines={2} />
        </FormField>
      </ModalForm>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    padding: spacing.md,
  },
  proximaCard: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  proximaLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  proximaValor: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 2,
  },
  proximaVenc: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    marginTop: 2,
  },
  list: {
    gap: spacing.sm,
    paddingBottom: 80,
  },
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
  cardPago: {
    borderLeftColor: colors.success,
    opacity: 0.8,
  },
  cardBody: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  cardLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  badge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgePago: { backgroundColor: colors.successLight },
  badgePendente: { backgroundColor: colors.primaryLight },
  badgeText: {
    fontWeight: '700',
    fontSize: 11,
    color: colors.text,
  },
  valor: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  detailRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: 2,
  },
  detail: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  saldo: {
    fontSize: 12,
    color: colors.danger,
    marginTop: 2,
    fontWeight: '600',
  },
  vencimento: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  dataPago: {
    fontSize: 12,
    color: colors.success,
    marginTop: 1,
  },
  cardActions: {
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  statusBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },
  statusBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  statusPago: {
    color: colors.success,
  },
  statusPendente: {
    color: colors.primary,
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
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: colors.primary,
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
  },
});
