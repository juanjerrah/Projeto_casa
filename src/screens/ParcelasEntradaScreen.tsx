import React, { useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import DatePickerField from '../components/DatePickerField';
import {
  CurrencyInput,
  FormField,
  Input,
  ToggleSwitch,
  formatCurrencyValue,
  parseCurrencyValue,
} from '../components/FormField';
import GruposParcelasInput, { GrupoItem, emptyGrupo } from '../components/GruposParcelasInput';
import ModalForm from '../components/ModalForm';
import SummaryCard from '../components/SummaryCard';
import { colors, radius, spacing } from '../components/theme';
import VencimentoField from '../components/VencimentoField';
import { useApp } from '../context/AppContext';
import { ParcelaEntrada } from '../types';
import { uid } from '../utils/uid';

// ─── Tipos ───────────────────────────────────────────────────────────────────

interface BatchForm {
  grupos: GrupoItem[]; // cada grupo tem seu próprio diaVencimento + mesAnoInicio
}

interface EditForm {
  numero: string;
  valor: string;
  vencimento: string;
  pago: boolean;
  dataPagamento: string;
  observacao: string;
}

function makeBatch(): BatchForm {
  return { grupos: [emptyGrupo(true)] };
}

const EMPTY_EDIT: EditForm = {
  numero: '',
  valor: '',
  vencimento: '',
  pago: false,
  dataPagamento: '',
  observacao: '',
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmt(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function gerarVencimento(dia: number, mesBase: Date, offset: number): string {
  const date = new Date(mesBase.getFullYear(), mesBase.getMonth() + offset, 1);
  return `${String(dia).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
}

// ─── Screen ──────────────────────────────────────────────────────────────────

export default function ParcelasEntradaScreen() {
  const {
    state,
    addParcelaEntrada,
    updateParcelaEntrada,
    deleteParcelaEntrada,
  } = useApp();

  const [batchVisible, setBatchVisible] = useState(false);
  const [editVisible, setEditVisible] = useState(false);
  const [editing, setEditing] = useState<ParcelaEntrada | null>(null);
  const [batch, setBatch] = useState<BatchForm>(makeBatch);
  const [form, setForm] = useState<EditForm>(EMPTY_EDIT);

  const parcelas = state.parcelasEntrada;
  const total = parcelas.reduce((s, p) => s + p.valor, 0);
  const pagas = parcelas.filter(p => p.pago);
  const totalPago = pagas.reduce((s, p) => s + p.valor, 0);
  const totalPendente = total - totalPago;

  // ─── Batch creation (append) ──────────────────────────────────────────────

  function openBatch() {
    setBatch(makeBatch());
    setBatchVisible(true);
  }

  async function handleBatchCreate() {
    // Validar todos os grupos
    for (const g of batch.grupos) {
      const qtd = parseInt(g.quantidade, 10);
      const valor = parseCurrencyValue(g.valor);
      const dia = parseInt(g.diaVencimento ?? '', 10);

      if (!qtd || qtd < 1) {
        Alert.alert('Atenção', 'Informe a quantidade em todos os grupos.');
        return;
      }
      if (!valor || valor <= 0) {
        Alert.alert('Atenção', 'Informe um valor válido em todos os grupos.');
        return;
      }
      if (!dia || dia < 1 || dia > 31) {
        Alert.alert('Atenção', 'Informe o dia de vencimento em todos os grupos (1–31).');
        return;
      }
    }

    // Gerar novas parcelas com numeração continuando a partir das existentes
    let numero = parcelas.length + 1;
    const novas: ParcelaEntrada[] = [];

    for (const g of batch.grupos) {
      const qtd = parseInt(g.quantidade, 10);
      const valor = parseCurrencyValue(g.valor);
      const dia = parseInt(g.diaVencimento!, 10);
      const mesBase = g.mesAnoInicio ?? new Date();

      for (let i = 0; i < qtd; i++) {
        novas.push({
          id: uid(),
          numero,
          valor,
          vencimento: gerarVencimento(dia, mesBase, i),
          pago: false,
          dataPagamento: '',
          observacao: '',
        });
        numero++;
      }
    }

    for (const p of novas) {
      await addParcelaEntrada(p);
    }
    setBatchVisible(false);
  }

  // ─── Individual edit ──────────────────────────────────────────────────────

  function openEdit(p: ParcelaEntrada) {
    setEditing(p);
    setForm({
      numero: String(p.numero),
      valor: formatCurrencyValue(p.valor),
      vencimento: p.vencimento,
      pago: p.pago,
      dataPagamento: p.dataPagamento,
      observacao: p.observacao,
    });
    setEditVisible(true);
  }

  async function handleEditSave() {
    const valorNum = parseCurrencyValue(form.valor);
    if (!valorNum || valorNum <= 0) {
      Alert.alert('Atenção', 'Informe um valor válido.');
      return;
    }
    await updateParcelaEntrada({
      id: editing!.id,
      numero: Number(form.numero) || editing!.numero,
      valor: valorNum,
      vencimento: form.vencimento,
      pago: form.pago,
      dataPagamento: form.pago ? form.dataPagamento : '',
      observacao: form.observacao,
    });
    setEditVisible(false);
  }

  function handleDelete(id: string) {
    Alert.alert('Excluir', 'Deseja excluir esta parcela?', [
      { text: 'Cancelar' },
      { text: 'Excluir', style: 'destructive', onPress: () => deleteParcelaEntrada(id) },
    ]);
  }

  function togglePago(p: ParcelaEntrada) {
    updateParcelaEntrada({
      ...p,
      pago: !p.pago,
      dataPagamento: !p.pago ? new Date().toLocaleDateString('pt-BR') : '',
    });
  }

  function setEditField<K extends keyof EditForm>(field: K) {
    return (value: EditForm[K]) => setForm(f => ({ ...f, [field]: value }));
  }

  // ─── Preview ──────────────────────────────────────────────────────────────

  function buildPreview() {
    const previews: { numero: number; vencimento: string; valor: number }[] = [];
    let num = parcelas.length + 1;

    for (const g of batch.grupos) {
      const qtd = parseInt(g.quantidade, 10) || 0;
      const val = parseCurrencyValue(g.valor);
      const dia = parseInt(g.diaVencimento ?? '', 10);
      const mesBase = g.mesAnoInicio ?? new Date();

      if (!dia || dia < 1 || dia > 31) continue;

      const show = Math.min(qtd, 3 - previews.length);
      for (let i = 0; i < show; i++) {
        previews.push({
          numero: num,
          vencimento: gerarVencimento(dia, mesBase, i),
          valor: val,
        });
        num++;
      }
      if (previews.length >= 3) { num += qtd - show; break; }
      num += qtd - show;
    }

    const totalQtd = batch.grupos.reduce((s, g) => s + (parseInt(g.quantidade, 10) || 0), 0);
    return { previews, totalQtd };
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  const { previews, totalQtd } = buildPreview();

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
            <Text style={styles.emptyIcon}>🏠</Text>
            <Text style={styles.emptyText}>Nenhuma parcela cadastrada.</Text>
            <Text style={styles.emptyHint}>Toque em + para adicionar parcelas da entrada.</Text>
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

      <TouchableOpacity style={styles.fab} onPress={openBatch}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {/* ── Modal: Adicionar parcelas ── */}
      <ModalForm
        visible={batchVisible}
        title="Adicionar Parcelas"
        onClose={() => setBatchVisible(false)}
        onSave={handleBatchCreate}
        saveLabel="Adicionar"
      >
        <GruposParcelasInput
          grupos={batch.grupos}
          onChange={grupos => setBatch({ grupos })}
          showVencimento
        />

        {previews.length > 0 && (
          <View style={styles.preview}>
            <Text style={styles.previewTitle}>
              Prévia — {parcelas.length > 0 ? `continuando do nº ${parcelas.length + 1}` : 'primeira cobrança'}:
            </Text>
            {previews.map(p => (
              <Text key={p.numero} style={styles.previewDate}>
                Parcela {p.numero}: {p.vencimento}
                {p.valor > 0
                  ? ` · ${p.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`
                  : ''}
              </Text>
            ))}
            {totalQtd > 3 && (
              <Text style={styles.previewMore}>... até parcela {parcelas.length + totalQtd}</Text>
            )}
          </View>
        )}
      </ModalForm>

      {/* ── Modal: Editar parcela individual ── */}
      <ModalForm
        visible={editVisible}
        title={`Editar Parcela ${editing?.numero ?? ''}`}
        onClose={() => setEditVisible(false)}
        onSave={handleEditSave}
      >
        <FormField label="Valor (R$)">
          <CurrencyInput value={form.valor} onChangeValue={setEditField('valor')} placeholder="0,00" />
        </FormField>
        <FormField label="Vencimento">
          <VencimentoField value={form.vencimento} onChange={setEditField('vencimento')} />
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
            <DatePickerField
              value={form.dataPagamento}
              onChange={setEditField('dataPagamento')}
              placeholder="Selecionar data do pagamento"
            />
          </FormField>
        )}
        <FormField label="Observação">
          <Input
            value={form.observacao}
            onChangeText={setEditField('observacao')}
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
  list: { gap: spacing.sm, paddingBottom: 100 },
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
  cardBody: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: spacing.md },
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
  empty: { alignItems: 'center', padding: spacing.xl, gap: spacing.sm },
  emptyIcon: { fontSize: 40 },
  emptyText: { fontSize: 16, color: colors.textSecondary, fontWeight: '600' },
  emptyHint: { fontSize: 13, color: colors.textMuted, textAlign: 'center' },
  preview: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.sm,
    padding: spacing.md,
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  previewTitle: { fontSize: 12, fontWeight: '700', color: colors.primary, marginBottom: spacing.xs },
  previewDate: { fontSize: 13, color: colors.text },
  previewMore: { fontSize: 12, color: colors.textSecondary, fontStyle: 'italic' },
});
