import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  ScrollView,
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
import VencimentoField, { MesAnoPickerField } from '../components/VencimentoField';
import { useApp } from '../context/AppContext';
import { ParcelaFinanciamento } from '../types';
import { uid } from '../utils/uid';

// ─── Tipos ───────────────────────────────────────────────────────────────────

interface BatchForm {
  grupos: GrupoItem[];
  diaVencimento: string;
  mesAnoInicio: Date;
}

interface AmortizacaoEntry {
  parcelaId: string;
  numero: number;
  vencimento: string;
  valor: string;
}

interface EditForm {
  numero: string;
  valor: string;
  amortizacao: string;
  juros: string;
  saldoDevedor: string;
  vencimento: string;
  pago: boolean;
  dataPagamento: string;
  observacao: string;
  amortizacoes: AmortizacaoEntry[];
}

const EMPTY_BATCH: BatchForm = {
  grupos: [emptyGrupo()],
  diaVencimento: '',
  mesAnoInicio: new Date(),
};

const EMPTY_EDIT: EditForm = {
  numero: '', valor: '', amortizacao: '', juros: '', saldoDevedor: '',
  vencimento: '', pago: false, dataPagamento: '', observacao: '', amortizacoes: [],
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

export default function FinanciamentoScreen() {
  const { state, updateParcelaFinanciamento, deleteParcelaFinanciamento, replaceFinanciamento } = useApp();

  const [batchVisible, setBatchVisible] = useState(false);
  const [editVisible, setEditVisible] = useState(false);
  const [selectorVisible, setSelectorVisible] = useState(false);
  const [editing, setEditing] = useState<ParcelaFinanciamento | null>(null);
  const [batch, setBatch] = useState<BatchForm>(EMPTY_BATCH);
  const [form, setForm] = useState<EditForm>(EMPTY_EDIT);

  const parcelas = state.financiamento;
  const pagas = parcelas.filter(p => p.pago || p.amortizada);
  const totalPago = pagas.reduce((s, p) => s + p.valor, 0);
  const pendentes = parcelas.filter(p => !p.pago && !p.amortizada);
  const proximaParcela = pendentes[0] ?? null;
  const saldoAtual = proximaParcela?.saldoDevedor ?? 0;

  // Parcelas disponíveis para amortizar: pendentes, excluindo a parcela em edição
  const parcelasParaAmortizar = useMemo(() => {
    if (!editing) return [];
    return parcelas
      .filter(p => !p.pago && !p.amortizada && p.id !== editing.id)
      .slice()
      .reverse(); // da mais distante para a mais atual
  }, [parcelas, editing]);

  // ─── Batch ───────────────────────────────────────────────────────────────

  function openBatch() { setBatch(EMPTY_BATCH); setBatchVisible(true); }

  async function handleBatchCreate() {
    const dia = parseInt(batch.diaVencimento, 10);
    if (!dia || dia < 1 || dia > 31) { Alert.alert('Atenção', 'Informe um dia de vencimento válido (1–31).'); return; }
    for (const g of batch.grupos) {
      if (!parseInt(g.quantidade, 10)) { Alert.alert('Atenção', 'Informe a quantidade em todos os grupos.'); return; }
      if (!parseCurrencyValue(g.valor)) { Alert.alert('Atenção', 'Informe um valor válido em todos os grupos.'); return; }
    }

    let numero = 1;
    const novas: ParcelaFinanciamento[] = [];
    for (const g of batch.grupos) {
      const qtd = parseInt(g.quantidade, 10);
      const valor = parseCurrencyValue(g.valor);
      for (let i = 0; i < qtd; i++) {
        novas.push({
          id: uid(), numero, valor,
          amortizacao: 0, juros: 0, saldoDevedor: 0,
          vencimento: gerarVencimento(dia, batch.mesAnoInicio, numero - 1),
          pago: false, amortizada: false, dataPagamento: '', observacao: '',
        });
        numero++;
      }
    }

    async function executar() { await replaceFinanciamento(novas); setBatchVisible(false); }

    if (parcelas.length > 0) {
      Alert.alert('Substituir parcelas', `Isso irá substituir as ${parcelas.length} parcela(s) existente(s). Continuar?`, [
        { text: 'Cancelar' },
        { text: 'Substituir', style: 'destructive', onPress: executar },
      ]);
    } else { await executar(); }
  }

  // ─── Edit ─────────────────────────────────────────────────────────────────

  function openEdit(p: ParcelaFinanciamento) {
    setEditing(p);
    setForm({
      numero: String(p.numero),
      valor: formatCurrencyValue(p.valor),
      amortizacao: p.amortizacao ? formatCurrencyValue(p.amortizacao) : '',
      juros: p.juros ? formatCurrencyValue(p.juros) : '',
      saldoDevedor: p.saldoDevedor ? formatCurrencyValue(p.saldoDevedor) : '',
      vencimento: p.vencimento,
      pago: p.pago,
      dataPagamento: p.dataPagamento,
      observacao: p.observacao,
      amortizacoes: [],
    });
    setEditVisible(true);
  }

  async function handleEditSave() {
    const valor = parseCurrencyValue(form.valor);
    if (!valor || valor <= 0) { Alert.alert('Atenção', 'Informe um valor válido.'); return; }

    for (const a of form.amortizacoes) {
      if (!parseCurrencyValue(a.valor)) {
        Alert.alert('Atenção', `Informe o valor amortizado para a parcela ${a.numero}.`);
        return;
      }
    }

    const temAmortizacoes = form.amortizacoes.length > 0;
    const hoje = new Date().toLocaleDateString('pt-BR');

    // Salva parcela atual
    await updateParcelaFinanciamento({
      id: editing!.id,
      numero: Number(form.numero) || editing!.numero,
      valor,
      amortizacao: parseCurrencyValue(form.amortizacao),
      juros: parseCurrencyValue(form.juros),
      saldoDevedor: parseCurrencyValue(form.saldoDevedor),
      vencimento: form.vencimento,
      pago: temAmortizacoes ? true : form.pago,
      amortizada: false,
      dataPagamento: temAmortizacoes
        ? (form.dataPagamento || hoje)
        : form.pago ? form.dataPagamento : '',
      observacao: form.observacao,
    });

    // Salva amortizações das parcelas selecionadas
    for (const a of form.amortizacoes) {
      const parcela = parcelas.find(p => p.id === a.parcelaId);
      if (!parcela) continue;
      await updateParcelaFinanciamento({
        ...parcela,
        amortizacao: parseCurrencyValue(a.valor),
        amortizada: true,
        pago: true,
        dataPagamento: hoje,
      });
    }

    setEditVisible(false);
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

  function setField<K extends keyof EditForm>(field: K) {
    return (value: EditForm[K]) => setForm(f => ({ ...f, [field]: value }));
  }

  // ─── Seletor de amortizações ──────────────────────────────────────────────

  const selectedIds = useMemo(
    () => new Set(form.amortizacoes.map(a => a.parcelaId)),
    [form.amortizacoes],
  );

  function toggleAmortizacao(p: ParcelaFinanciamento) {
    setForm(f => {
      const exists = f.amortizacoes.some(a => a.parcelaId === p.id);
      return {
        ...f,
        amortizacoes: exists
          ? f.amortizacoes.filter(a => a.parcelaId !== p.id)
          : [...f.amortizacoes, { parcelaId: p.id, numero: p.numero, vencimento: p.vencimento, valor: '' }],
      };
    });
  }

  function updateAmortizacaoValor(parcelaId: string, valor: string) {
    setForm(f => ({
      ...f,
      amortizacoes: f.amortizacoes.map(a => a.parcelaId === parcelaId ? { ...a, valor } : a),
    }));
  }

  // ─── Preview batch ────────────────────────────────────────────────────────

  function buildPreview() {
    const dia = parseInt(batch.diaVencimento, 10);
    const totalQtd = batch.grupos.reduce((s, g) => s + (parseInt(g.quantidade, 10) || 0), 0);
    if (!dia || !totalQtd) return { previews: [], totalQtd };
    const previews: { numero: number; vencimento: string; valor: number }[] = [];
    let num = 1;
    for (const g of batch.grupos) {
      const qtd = parseInt(g.quantidade, 10) || 0;
      const val = parseCurrencyValue(g.valor);
      const show = Math.min(qtd, 3 - previews.length);
      for (let i = 0; i < show; i++) {
        previews.push({ numero: num, vencimento: gerarVencimento(dia, batch.mesAnoInicio, num - 1), valor: val });
        num++;
      }
      if (previews.length >= 3) { num += qtd - show; break; }
      num += qtd - show;
    }
    return { previews, totalQtd };
  }

  const { previews: batchPreviews, totalQtd: batchTotal } = buildPreview();

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <View style={styles.container}>
      <SummaryCard
        items={[
          { label: 'Total Pago', value: fmt(totalPago), bgColor: colors.successLight, color: colors.success },
          { label: 'Saldo Devedor', value: fmt(saldoAtual), bgColor: colors.dangerLight, color: colors.danger },
          { label: 'Quitadas', value: `${pagas.length}/${parcelas.length}`, bgColor: colors.primaryLight, color: colors.primary },
          { label: 'Restantes', value: String(pendentes.length), bgColor: colors.warningLight, color: colors.warning },
        ]}
      />

      {proximaParcela && (
        <View style={styles.proximaCard}>
          <Text style={styles.proximaLabel}>Próxima parcela</Text>
          <Text style={styles.proximaValor}>{fmt(proximaParcela.valor)}</Text>
          {proximaParcela.vencimento ? <Text style={styles.proximaVenc}>Venc: {proximaParcela.vencimento}</Text> : null}
        </View>
      )}

      <FlatList
        data={parcelas}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🏦</Text>
            <Text style={styles.emptyText}>Nenhuma parcela cadastrada.</Text>
            <Text style={styles.emptyHint}>Toque em + para gerar as parcelas do financiamento.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={[
            styles.card,
            item.amortizada && styles.cardAmortizada,
            !item.amortizada && item.pago && styles.cardPago,
          ]}>
            <TouchableOpacity style={styles.cardBody} onPress={() => openEdit(item)}>
              <View style={styles.cardLeft}>
                <View style={[
                  styles.badge,
                  item.amortizada ? styles.badgeAmortizada : item.pago ? styles.badgePago : styles.badgePendente,
                ]}>
                  <Text style={styles.badgeText}>{String(item.numero).padStart(3, '0')}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.valor}>{fmt(item.valor)}</Text>
                  <View style={styles.detailRow}>
                    {item.amortizacao > 0 && <Text style={styles.detail}>Amort: {fmt(item.amortizacao)}</Text>}
                    {item.juros > 0 && <Text style={styles.detail}>Juros: {fmt(item.juros)}</Text>}
                  </View>
                  {item.saldoDevedor > 0 && <Text style={styles.saldo}>Saldo: {fmt(item.saldoDevedor)}</Text>}
                  {item.vencimento ? <Text style={styles.vencimento}>Venc: {item.vencimento}</Text> : null}
                  {item.dataPagamento ? <Text style={styles.dataPago}>{item.amortizada ? 'Amort.' : 'Pago'} em: {item.dataPagamento}</Text> : null}
                </View>
              </View>
              <View style={styles.cardActions}>
                {item.amortizada ? (
                  <View style={styles.amortizadaTag}>
                    <Text style={styles.amortizadaTagText}>Amortizada</Text>
                  </View>
                ) : (
                  <TouchableOpacity onPress={() => togglePago(item)} style={styles.statusBtn}>
                    <Text style={[styles.statusBtnText, item.pago ? styles.statusPago : styles.statusPendente]}>
                      {item.pago ? 'Pago' : 'Pendente'}
                    </Text>
                  </TouchableOpacity>
                )}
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

      {/* ── Modal: Gerar em lote ── */}
      <ModalForm visible={batchVisible} title="Gerar Parcelas do Financiamento"
        onClose={() => setBatchVisible(false)} onSave={handleBatchCreate} saveLabel="Gerar">
        <FormField label="Grupos de Parcelas">
          <GruposParcelasInput grupos={batch.grupos} onChange={grupos => setBatch(f => ({ ...f, grupos }))} />
        </FormField>
        <FormField label="Dia do Vencimento">
          <Input value={batch.diaVencimento} onChangeText={v => {
            const d = v.replace(/\D/g, '').slice(0, 2);
            const n = parseInt(d, 10);
            if (!d || (n >= 1 && n <= 31)) setBatch(f => ({ ...f, diaVencimento: d }));
          }} keyboardType="numeric" maxLength={2} placeholder="Ex: 10" />
        </FormField>
        <FormField label="Primeiro Vencimento (Mês / Ano)">
          <MesAnoPickerField value={batch.mesAnoInicio} onChange={date => setBatch(f => ({ ...f, mesAnoInicio: date }))} />
        </FormField>
        {batchPreviews.length > 0 && (
          <View style={styles.preview}>
            <Text style={styles.previewTitle}>Prévia:</Text>
            {batchPreviews.map(p => (
              <Text key={p.numero} style={styles.previewDate}>
                Parcela {p.numero}: {p.vencimento}
                {p.valor > 0 ? ` · ${p.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}` : ''}
              </Text>
            ))}
            {batchTotal > 3 && <Text style={styles.previewMore}>... até parcela {batchTotal}</Text>}
          </View>
        )}
      </ModalForm>

      {/* ── Modal: Editar parcela ── */}
      <ModalForm visible={editVisible} title={`Parcela ${editing?.numero ?? ''}`}
        onClose={() => setEditVisible(false)} onSave={handleEditSave}>
        <FormField label="Valor Total da Parcela (R$)">
          <CurrencyInput value={form.valor} onChangeValue={setField('valor')} placeholder="0,00" />
        </FormField>
        <FormField label="Amortização (R$) — opcional">
          <CurrencyInput value={form.amortizacao} onChangeValue={setField('amortizacao')} placeholder="0,00" />
        </FormField>
        <FormField label="Juros (R$) — opcional">
          <CurrencyInput value={form.juros} onChangeValue={setField('juros')} placeholder="0,00" />
        </FormField>
        <FormField label="Saldo Devedor após pagamento (R$) — opcional">
          <CurrencyInput value={form.saldoDevedor} onChangeValue={setField('saldoDevedor')} placeholder="0,00" />
        </FormField>
        <FormField label="Vencimento">
          <VencimentoField value={form.vencimento} onChange={setField('vencimento')} />
        </FormField>
        <FormField label="Status">
          <ToggleSwitch value={form.pago} onToggle={() => setForm(f => ({ ...f, pago: !f.pago }))} labelOn="Pago" labelOff="Pendente" />
        </FormField>
        {form.pago && (
          <FormField label="Data do Pagamento">
            <DatePickerField value={form.dataPagamento} onChange={setField('dataPagamento')} placeholder="Selecionar data" />
          </FormField>
        )}
        <FormField label="Observação">
          <Input value={form.observacao} onChangeText={setField('observacao')} placeholder="Opcional" multiline numberOfLines={2} />
        </FormField>

        {/* ── Seção de Amortização de Parcelas ── */}
        <View style={styles.amortizacaoSection}>
          <Text style={styles.amortizacaoSectionTitle}>Amortização de Parcelas</Text>
          <Text style={styles.amortizacaoSectionDesc}>
            Selecione as parcelas quitadas antecipadamente neste pagamento.
          </Text>

          <TouchableOpacity
            style={[styles.selectorBtn, parcelasParaAmortizar.length === 0 && styles.selectorBtnDisabled]}
            onPress={() => parcelasParaAmortizar.length > 0 && setSelectorVisible(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.selectorBtnText}>
              {parcelasParaAmortizar.length === 0
                ? 'Sem parcelas pendentes para amortizar'
                : `Selecionar parcelas (${parcelasParaAmortizar.length} disponíveis)`}
            </Text>
          </TouchableOpacity>

          {form.amortizacoes.length > 0 && (
            <View style={styles.amortizacoesList}>
              {form.amortizacoes.map(a => (
                <View key={a.parcelaId} style={styles.amortizacaoItem}>
                  <View style={styles.amortizacaoItemHeader}>
                    <Text style={styles.amortizacaoItemLabel}>
                      Parcela {String(a.numero).padStart(3, '0')}
                      {a.vencimento ? `  ·  ${a.vencimento}` : ''}
                    </Text>
                    <TouchableOpacity onPress={() => setForm(f => ({
                      ...f, amortizacoes: f.amortizacoes.filter(x => x.parcelaId !== a.parcelaId),
                    }))}>
                      <Text style={styles.removeAmort}>✕</Text>
                    </TouchableOpacity>
                  </View>
                  <CurrencyInput
                    value={a.valor}
                    onChangeValue={v => updateAmortizacaoValor(a.parcelaId, v)}
                    placeholder="Valor amortizado (R$)"
                  />
                </View>
              ))}
              <Text style={styles.amortizacaoHint}>
                💡 Ao salvar, as parcelas acima serão marcadas como amortizadas e esta parcela como paga.
              </Text>
            </View>
          )}
        </View>
      </ModalForm>

      {/* ── Modal: Seletor de parcelas para amortizar ── */}
      <Modal visible={selectorVisible} animationType="slide" transparent onRequestClose={() => setSelectorVisible(false)}>
        <View style={styles.selectorOverlay}>
          <View style={styles.selectorSheet}>
            <View style={styles.selectorHeader}>
              <Text style={styles.selectorTitle}>Selecionar Parcelas para Amortizar</Text>
              <Text style={styles.selectorSubtitle}>Da mais distante para a mais atual</Text>
            </View>

            <FlatList
              data={parcelasParaAmortizar}
              keyExtractor={p => p.id}
              style={styles.selectorList}
              renderItem={({ item }) => {
                const selected = selectedIds.has(item.id);
                return (
                  <TouchableOpacity
                    style={[styles.selectorItem, selected && styles.selectorItemSelected]}
                    onPress={() => toggleAmortizacao(item)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.selectorCheckbox, selected && styles.selectorCheckboxOn]}>
                      {selected && <Text style={styles.selectorCheck}>✓</Text>}
                    </View>
                    <View style={styles.selectorItemInfo}>
                      <Text style={[styles.selectorItemNum, selected && styles.selectorItemNumSelected]}>
                        Parcela {String(item.numero).padStart(3, '0')}
                      </Text>
                      {item.vencimento ? (
                        <Text style={styles.selectorItemVenc}>{item.vencimento}</Text>
                      ) : null}
                    </View>
                    <Text style={[styles.selectorItemValor, selected && styles.selectorItemValorSelected]}>
                      {fmt(item.valor)}
                    </Text>
                  </TouchableOpacity>
                );
              }}
            />

            <View style={styles.selectorFooter}>
              <Text style={styles.selectorCount}>
                {selectedIds.size} parcela{selectedIds.size !== 1 ? 's' : ''} selecionada{selectedIds.size !== 1 ? 's' : ''}
              </Text>
              <TouchableOpacity style={styles.selectorConfirmBtn} onPress={() => setSelectorVisible(false)}>
                <Text style={styles.selectorConfirmText}>Confirmar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: spacing.md },
  proximaCard: { backgroundColor: colors.primary, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md },
  proximaLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '600', textTransform: 'uppercase' },
  proximaValor: { color: '#fff', fontSize: 22, fontWeight: '800', marginTop: 2 },
  proximaVenc: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 2 },
  list: { gap: spacing.sm, paddingBottom: 100 },
  card: {
    backgroundColor: colors.card, borderRadius: radius.md, borderLeftWidth: 4,
    borderLeftColor: colors.primary, elevation: 1,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 },
  },
  cardPago: { borderLeftColor: colors.success, opacity: 0.8 },
  cardAmortizada: { borderLeftColor: colors.purple, opacity: 0.8 },
  cardBody: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: spacing.md },
  cardLeft: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  badge: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  badgePago: { backgroundColor: colors.successLight },
  badgePendente: { backgroundColor: colors.primaryLight },
  badgeAmortizada: { backgroundColor: colors.purpleLight },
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
  amortizadaTag: { backgroundColor: colors.purpleLight, borderRadius: radius.sm, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  amortizadaTagText: { fontSize: 11, fontWeight: '700', color: colors.purple },
  deleteBtn: { color: colors.danger, fontSize: 16, fontWeight: '700' },
  fab: {
    position: 'absolute', bottom: spacing.xl, right: spacing.xl,
    width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center', elevation: 6,
    shadowColor: colors.primary, shadowOpacity: 0.4, shadowRadius: 8, shadowOffset: { width: 0, height: 4 },
  },
  fabText: { color: '#fff', fontSize: 28, lineHeight: 32 },
  empty: { alignItems: 'center', padding: spacing.xl, gap: spacing.sm },
  emptyIcon: { fontSize: 40 },
  emptyText: { fontSize: 16, color: colors.textSecondary, fontWeight: '600' },
  emptyHint: { fontSize: 13, color: colors.textMuted, textAlign: 'center' },
  preview: { backgroundColor: colors.primaryLight, borderRadius: radius.sm, padding: spacing.md, gap: spacing.xs, marginTop: spacing.xs },
  previewTitle: { fontSize: 12, fontWeight: '700', color: colors.primary, marginBottom: spacing.xs },
  previewDate: { fontSize: 13, color: colors.text },
  previewMore: { fontSize: 12, color: colors.textSecondary, fontStyle: 'italic' },

  // ── Seção de amortização ──
  amortizacaoSection: {
    marginTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  amortizacaoSectionTitle: { fontSize: 14, fontWeight: '800', color: colors.text },
  amortizacaoSectionDesc: { fontSize: 12, color: colors.textSecondary },
  selectorBtn: {
    borderWidth: 1, borderColor: colors.primary, borderStyle: 'dashed',
    borderRadius: radius.md, padding: spacing.md, alignItems: 'center',
  },
  selectorBtnDisabled: { borderColor: colors.border },
  selectorBtnText: { color: colors.primary, fontWeight: '700', fontSize: 14 },
  amortizacoesList: { gap: spacing.sm },
  amortizacaoItem: {
    borderWidth: 1, borderColor: colors.purpleLight,
    borderRadius: radius.md, padding: spacing.md, gap: spacing.sm,
    backgroundColor: colors.bg,
  },
  amortizacaoItemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  amortizacaoItemLabel: { fontSize: 13, fontWeight: '700', color: colors.purple },
  removeAmort: { color: colors.danger, fontSize: 16, fontWeight: '700' },
  amortizacaoHint: { fontSize: 12, color: colors.textSecondary, lineHeight: 18 },

  // ── Seletor Modal ──
  selectorOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  selectorSheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
    maxHeight: '80%',
  },
  selectorHeader: { padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  selectorTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  selectorSubtitle: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  selectorList: { flexGrow: 0 },
  selectorItem: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  selectorItemSelected: { backgroundColor: colors.purpleLight },
  selectorCheckbox: {
    width: 22, height: 22, borderRadius: 11,
    borderWidth: 2, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  selectorCheckboxOn: { backgroundColor: colors.purple, borderColor: colors.purple },
  selectorCheck: { color: '#fff', fontSize: 13, fontWeight: '700' },
  selectorItemInfo: { flex: 1 },
  selectorItemNum: { fontSize: 14, fontWeight: '700', color: colors.text },
  selectorItemNumSelected: { color: colors.purple },
  selectorItemVenc: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  selectorItemValor: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  selectorItemValorSelected: { color: colors.purple },
  selectorFooter: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border,
  },
  selectorCount: { fontSize: 13, color: colors.textSecondary, fontWeight: '600' },
  selectorConfirmBtn: {
    backgroundColor: colors.purple, borderRadius: radius.md,
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
  },
  selectorConfirmText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
