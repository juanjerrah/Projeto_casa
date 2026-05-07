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
import ModalForm from '../components/ModalForm';
import SummaryCard from '../components/SummaryCard';
import { colors, radius, spacing } from '../components/theme';
import { MesAnoPickerField } from '../components/VencimentoField';
import { useApp } from '../context/AppContext';
import { JurosObra } from '../types';
import { uid } from '../utils/uid';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmt(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function parseDataEntrega(dateStr: string): Date | null {
  if (!dateStr) return null;
  const [d, m, y] = dateStr.split('/').map(Number);
  if (!d || !m || !y) return null;
  return new Date(y, m - 1, d);
}

function isEntregue(dataEntrega: string): boolean {
  const date = parseDataEntrega(dataEntrega);
  if (!date) return false;
  return new Date() > date;
}

function mesFromDate(date: Date): string {
  return `${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
}

// ─── Tipos ───────────────────────────────────────────────────────────────────

interface FormState {
  mes: Date;
  valor: string;
  pago: boolean;
  dataPagamento: string;
  observacao: string;
}

function emptyForm(): FormState {
  return {
    mes: new Date(),
    valor: '',
    pago: false,
    dataPagamento: '',
    observacao: '',
  };
}

// ─── Screen ──────────────────────────────────────────────────────────────────

export default function JurosObraScreen() {
  const { state, addJurosObra, updateJurosObra, deleteJurosObra, saveDataEntrega } = useApp();

  const [modalVisible, setModalVisible] = useState(false);
  const [dataEntregaModal, setDataEntregaModal] = useState(false);
  const [editing, setEditing] = useState<JurosObra | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [dataEntregaTemp, setDataEntregaTemp] = useState('');

  const juros = state.jurosObra;
  const dataEntrega = state.dataEntrega;
  const entregue = isEntregue(dataEntrega);

  const totalPago = juros.filter(j => j.pago).reduce((s, j) => s + j.valor, 0);
  const totalPendente = juros.filter(j => !j.pago).reduce((s, j) => s + j.valor, 0);
  const totalGeral = totalPago + totalPendente;

  // ─── Data de entrega ─────────────────────────────────────────────────────

  function openDataEntrega() {
    setDataEntregaTemp(dataEntrega);
    setDataEntregaModal(true);
  }

  async function handleSaveDataEntrega() {
    await saveDataEntrega(dataEntregaTemp);
    setDataEntregaModal(false);
  }

  // ─── CRUD ─────────────────────────────────────────────────────────────────

  function openNew() {
    setEditing(null);
    setForm(emptyForm());
    setModalVisible(true);
  }

  function openEdit(j: JurosObra) {
    setEditing(j);
    const [m, y] = j.mes.split('/').map(Number);
    setForm({
      mes: new Date(y, m - 1, 1),
      valor: j.valor > 0 ? formatCurrencyValue(j.valor) : '',
      pago: j.pago,
      dataPagamento: j.dataPagamento,
      observacao: j.observacao,
    });
    setModalVisible(true);
  }

  async function handleSave() {
    const valor = parseCurrencyValue(form.valor);
    const mes = mesFromDate(form.mes);

    const payload: JurosObra = {
      id: editing?.id ?? uid(),
      mes,
      valor,
      pago: form.pago,
      dataPagamento: form.pago ? form.dataPagamento : '',
      observacao: form.observacao,
    };

    if (editing) {
      await updateJurosObra(payload);
    } else {
      await addJurosObra(payload);
    }
    setModalVisible(false);
  }

  function handleDelete(id: string) {
    Alert.alert('Excluir', 'Deseja excluir este lançamento?', [
      { text: 'Cancelar' },
      { text: 'Excluir', style: 'destructive', onPress: () => deleteJurosObra(id) },
    ]);
  }

  function togglePago(j: JurosObra) {
    updateJurosObra({
      ...j,
      pago: !j.pago,
      dataPagamento: !j.pago ? new Date().toLocaleDateString('pt-BR') : '',
    });
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <View style={styles.container}>
      {/* Banner de data de entrega */}
      <TouchableOpacity
        style={[styles.entregaBanner, entregue && styles.entregaBannerDone]}
        onPress={openDataEntrega}
        activeOpacity={0.8}
      >
        {entregue ? (
          <Text style={styles.entregaBannerText}>
            🏠 Imóvel entregue em {dataEntrega} — juros encerrados
          </Text>
        ) : dataEntrega ? (
          <Text style={styles.entregaBannerText}>
            🏗️ Previsão de entrega: {dataEntrega}  ·  <Text style={styles.entregaLink}>Editar</Text>
          </Text>
        ) : (
          <Text style={[styles.entregaBannerText, styles.entregaBannerEmpty]}>
            📅 Toque para definir a data de entrega do imóvel
          </Text>
        )}
      </TouchableOpacity>

      <SummaryCard
        items={[
          { label: 'Total Pago', value: fmt(totalPago), bgColor: colors.successLight, color: colors.success },
          { label: 'Pendente', value: fmt(totalPendente), bgColor: colors.dangerLight, color: colors.danger },
          { label: 'Total Geral', value: fmt(totalGeral), bgColor: colors.primaryLight, color: colors.primary },
          { label: 'Meses', value: String(juros.length), bgColor: colors.warningLight, color: colors.warning },
        ]}
      />

      <FlatList
        data={juros}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🏗️</Text>
            <Text style={styles.emptyText}>Nenhum lançamento cadastrado.</Text>
            <Text style={styles.emptyHint}>
              {entregue
                ? 'O imóvel foi entregue. Não há mais juros de obra.'
                : 'Toque em + para lançar o juros do mês.'}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.card, item.pago && styles.cardPago]}>
            <TouchableOpacity style={styles.cardBody} onPress={() => openEdit(item)}>
              <View style={styles.cardLeft}>
                <View style={[styles.mesBadge, item.pago ? styles.mesBadgePago : styles.mesBadgePendente]}>
                  <Text style={styles.mesBadgeText}>{item.mes}</Text>
                </View>
                <View>
                  {item.valor > 0 ? (
                    <Text style={styles.valor}>{fmt(item.valor)}</Text>
                  ) : (
                    <View style={styles.semValorBadge}>
                      <Text style={styles.semValorText}>Valor a definir</Text>
                    </View>
                  )}
                  {item.pago && item.dataPagamento ? (
                    <Text style={styles.dataPago}>Pago em: {item.dataPagamento}</Text>
                  ) : null}
                  {item.observacao ? (
                    <Text style={styles.obs}>{item.observacao}</Text>
                  ) : null}
                </View>
              </View>
              <View style={styles.cardActions}>
                <TouchableOpacity onPress={() => togglePago(item)} style={styles.statusBtn}>
                  <Text style={[styles.statusText, item.pago ? styles.statusPago : styles.statusPendente]}>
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

      {!entregue && (
        <TouchableOpacity style={styles.fab} onPress={openNew}>
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      )}

      {/* ── Modal: lançar/editar juros ── */}
      <ModalForm
        visible={modalVisible}
        title={editing ? `Editar — ${editing.mes}` : 'Novo Juros de Obra'}
        onClose={() => setModalVisible(false)}
        onSave={handleSave}
      >
        <FormField label="Mês de referência">
          <MesAnoPickerField
            value={form.mes}
            onChange={date => setForm(f => ({ ...f, mes: date }))}
          />
        </FormField>
        <FormField label="Valor (R$) — opcional">
          <CurrencyInput
            value={form.valor}
            onChangeValue={v => setForm(f => ({ ...f, valor: v }))}
            placeholder="Preencher quando receber o boleto"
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
            <DatePickerField
              value={form.dataPagamento}
              onChange={v => setForm(f => ({ ...f, dataPagamento: v }))}
              placeholder="Selecionar data do pagamento"
            />
          </FormField>
        )}
        <FormField label="Observação">
          <Input
            value={form.observacao}
            onChangeText={v => setForm(f => ({ ...f, observacao: v }))}
            placeholder="Opcional"
            multiline
            numberOfLines={2}
          />
        </FormField>
      </ModalForm>

      {/* ── Modal: data de entrega ── */}
      <ModalForm
        visible={dataEntregaModal}
        title="Data de Entrega do Imóvel"
        onClose={() => setDataEntregaModal(false)}
        onSave={handleSaveDataEntrega}
        saveLabel="Salvar"
      >
        <FormField label="Data de entrega prevista">
          <DatePickerField
            value={dataEntregaTemp}
            onChange={setDataEntregaTemp}
            placeholder="Selecionar data de entrega"
          />
        </FormField>
        {dataEntregaTemp ? (
          <Text style={styles.entregaHint}>
            {isEntregue(dataEntregaTemp)
              ? '✅ Imóvel já entregue nesta data — o FAB de adicionar será ocultado.'
              : '⏳ Imóvel ainda não entregue — juros continuam ativos.'}
          </Text>
        ) : null}
      </ModalForm>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  entregaBanner: {
    backgroundColor: colors.warningLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  entregaBannerDone: { backgroundColor: colors.successLight },
  entregaBannerText: { fontSize: 13, color: colors.text, fontWeight: '600' },
  entregaBannerEmpty: { color: colors.textMuted },
  entregaLink: { color: colors.primary },
  list: { gap: spacing.sm, padding: spacing.md, paddingBottom: 100 },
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
  mesBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    alignItems: 'center',
    minWidth: 64,
  },
  mesBadgePago: { backgroundColor: colors.successLight },
  mesBadgePendente: { backgroundColor: colors.warningLight },
  mesBadgeText: { fontSize: 12, fontWeight: '800', color: colors.text },
  valor: { fontSize: 16, fontWeight: '700', color: colors.text },
  semValorBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: colors.border,
    alignSelf: 'flex-start',
  },
  semValorText: { fontSize: 11, color: colors.textSecondary, fontWeight: '600' },
  dataPago: { fontSize: 12, color: colors.success, marginTop: 2 },
  obs: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  cardActions: { alignItems: 'flex-end', gap: spacing.sm },
  statusBtn: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  statusText: { fontSize: 12, fontWeight: '700' },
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
    backgroundColor: colors.warning,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: colors.warning,
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  fabText: { color: '#fff', fontSize: 28, lineHeight: 32 },
  empty: { alignItems: 'center', padding: spacing.xl, gap: spacing.sm },
  emptyIcon: { fontSize: 40 },
  emptyText: { fontSize: 16, color: colors.textSecondary, fontWeight: '600' },
  emptyHint: { fontSize: 13, color: colors.textMuted, textAlign: 'center' },
  entregaHint: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    lineHeight: 18,
  },
});
