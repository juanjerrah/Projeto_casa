import React, { useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import DonutChart from '../components/DonutChart';
import { colors, radius, spacing } from '../components/theme';
import { useApp } from '../context/AppContext';
import { Comodo, ParcelaEntrada, ParcelaFinanciamento } from '../types';

// ─── Helpers ────────────────────────────────────────────────────────────────

function fmt(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function fmtShort(value: number): string {
  if (value >= 1_000_000) return `R$ ${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `R$ ${(value / 1_000).toFixed(1)}k`;
  return fmt(value);
}

function totalComodo(c: Comodo): number {
  return c.itens.reduce((s, i) => s + i.valorUnitario * i.quantidade, 0);
}

function progressPercent(paid: number, total: number): number {
  return total > 0 ? Math.min((paid / total) * 100, 100) : 0;
}

// ─── Sub-components ──────────────────────────────────────────────────────────

interface SectionHeaderProps {
  icon: string;
  title: string;
  color: string;
}
function SectionHeader({ icon, title, color }: SectionHeaderProps) {
  return (
    <View style={sectionStyles.header}>
      <View style={[sectionStyles.iconBg, { backgroundColor: color + '22' }]}>
        <Text style={sectionStyles.icon}>{icon}</Text>
      </View>
      <Text style={sectionStyles.title}>{title}</Text>
    </View>
  );
}

interface ProgressBarProps {
  pct: number;
  color: string;
  leftLabel: string;
  rightLabel: string;
}
function ProgressBar({ pct, color, leftLabel, rightLabel }: ProgressBarProps) {
  return (
    <View style={pbStyles.container}>
      <View style={pbStyles.track}>
        <View style={[pbStyles.fill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
      <View style={pbStyles.labels}>
        <Text style={pbStyles.label}>{leftLabel}</Text>
        <Text style={[pbStyles.pct, { color }]}>{pct.toFixed(0)}%</Text>
        <Text style={pbStyles.label}>{rightLabel}</Text>
      </View>
    </View>
  );
}

interface StatRowProps {
  items: { label: string; value: string; color?: string }[];
}
function StatRow({ items }: StatRowProps) {
  return (
    <View style={statStyles.row}>
      {items.map((item, i) => (
        <View key={i} style={statStyles.item}>
          <Text style={[statStyles.value, item.color ? { color: item.color } : undefined]}>
            {item.value}
          </Text>
          <Text style={statStyles.label}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

interface HBarProps {
  label: string;
  value: number;
  maxValue: number;
  color: string;
  icon: string;
}
function HBar({ label, value, maxValue, color, icon }: HBarProps) {
  const pct = maxValue > 0 ? (value / maxValue) * 100 : 0;
  return (
    <View style={hbarStyles.row}>
      <Text style={hbarStyles.icon}>{icon}</Text>
      <View style={hbarStyles.info}>
        <View style={hbarStyles.labelRow}>
          <Text style={hbarStyles.label} numberOfLines={1}>{label}</Text>
          <Text style={[hbarStyles.val, { color }]}>{fmtShort(value)}</Text>
        </View>
        <View style={hbarStyles.track}>
          <View style={[hbarStyles.fill, { width: `${pct}%`, backgroundColor: color }]} />
        </View>
      </View>
    </View>
  );
}

// ─── Parcelas Entrada section ─────────────────────────────────────────────

function EntradaSection({ parcelas }: { parcelas: ParcelaEntrada[] }) {
  const total = parcelas.reduce((s, p) => s + p.valor, 0);
  const pago = parcelas.filter(p => p.pago).reduce((s, p) => s + p.valor, 0);
  const pendente = total - pago;
  const pagas = parcelas.filter(p => p.pago).length;
  const proxima = parcelas.filter(p => !p.pago).sort((a, b) => a.numero - b.numero)[0];
  const pct = progressPercent(pago, total);

  return (
    <View style={cardStyles.card}>
      <SectionHeader icon="🏠" title="Parcelas da Entrada" color={colors.warning} />
      <ProgressBar
        pct={pct}
        color={colors.warning}
        leftLabel={`Pagas: ${pagas}/${parcelas.length}`}
        rightLabel={`${pct.toFixed(0)}% quitado`}
      />
      <StatRow
        items={[
          { label: 'Total', value: fmtShort(total), color: colors.text },
          { label: 'Pago', value: fmtShort(pago), color: colors.success },
          { label: 'Pendente', value: fmtShort(pendente), color: colors.danger },
        ]}
      />
      {proxima && (
        <View style={cardStyles.nextRow}>
          <Text style={cardStyles.nextLabel}>Próxima</Text>
          <Text style={cardStyles.nextVal}>
            {fmt(proxima.valor)}
            {proxima.vencimento ? ` · ${proxima.vencimento}` : ''}
          </Text>
        </View>
      )}
    </View>
  );
}

// ─── Financiamento section ────────────────────────────────────────────────

function FinanciamentoSection({ parcelas }: { parcelas: ParcelaFinanciamento[] }) {
  const totalPago = parcelas.filter(p => p.pago).reduce((s, p) => s + p.valor, 0);
  const pagas = parcelas.filter(p => p.pago).length;
  const pendentes = parcelas.filter(p => !p.pago);
  const proxima = pendentes[0] ?? null;
  const saldoDevedor = proxima?.saldoDevedor ?? 0;
  const pct = progressPercent(pagas, parcelas.length);

  return (
    <View style={cardStyles.card}>
      <SectionHeader icon="🏦" title="Financiamento" color={colors.primary} />
      <ProgressBar
        pct={pct}
        color={colors.primary}
        leftLabel={`Pagas: ${pagas}/${parcelas.length}`}
        rightLabel={`${pct.toFixed(0)}% quitado`}
      />
      <StatRow
        items={[
          { label: 'Total Pago', value: fmtShort(totalPago), color: colors.success },
          { label: 'Saldo Devedor', value: fmtShort(saldoDevedor), color: colors.danger },
          { label: 'Restantes', value: String(pendentes.length), color: colors.primary },
        ]}
      />
      {proxima && (
        <View style={cardStyles.nextRow}>
          <Text style={cardStyles.nextLabel}>Próxima</Text>
          <Text style={cardStyles.nextVal}>
            {fmt(proxima.valor)}
            {proxima.vencimento ? ` · ${proxima.vencimento}` : ''}
          </Text>
        </View>
      )}
    </View>
  );
}

// ─── Enxoval section ─────────────────────────────────────────────────────

function EnxovalSection({ comodos }: { comodos: Comodo[] }) {
  const totalGeral = comodos.reduce((s, c) => s + totalComodo(c), 0);
  const comprado = comodos.reduce(
    (s, c) => s + c.itens.filter(i => i.comprado).reduce((si, i) => si + i.valorUnitario * i.quantidade, 0),
    0,
  );
  const pendente = totalGeral - comprado;
  const totalItens = comodos.reduce((s, c) => s + c.itens.length, 0);
  const compradosCount = comodos.reduce((s, c) => s + c.itens.filter(i => i.comprado).length, 0);
  const pct = progressPercent(comprado, totalGeral);
  const maxComodo = Math.max(...comodos.map(c => totalComodo(c)), 1);

  const COMODO_COLORS = [
    colors.purple, colors.primary, colors.warning,
    colors.success, colors.danger, '#0891B2', '#BE185D', '#D97706',
  ];

  return (
    <View style={cardStyles.card}>
      <SectionHeader icon="🛋️" title="Enxoval da Casa" color={colors.purple} />
      <ProgressBar
        pct={pct}
        color={colors.purple}
        leftLabel={`${compradosCount}/${totalItens} itens`}
        rightLabel={`${pct.toFixed(0)}% comprado`}
      />
      <StatRow
        items={[
          { label: 'Total', value: fmtShort(totalGeral), color: colors.purple },
          { label: 'Comprado', value: fmtShort(comprado), color: colors.success },
          { label: 'Pendente', value: fmtShort(pendente), color: colors.warning },
        ]}
      />
      {comodos.length > 0 && (
        <View style={enxStyles.barsContainer}>
          <Text style={enxStyles.barsTitle}>Por cômodo</Text>
          {comodos.map((c, i) => (
            <HBar
              key={c.id}
              label={`${c.icone} ${c.nome}`}
              value={totalComodo(c)}
              maxValue={maxComodo}
              color={COMODO_COLORS[i % COMODO_COLORS.length]}
              icon=""
            />
          ))}
        </View>
      )}
    </View>
  );
}

// ─── Main Dashboard ──────────────────────────────────────────────────────

export default function DashboardScreen() {
  const { state } = useApp();

  const totals = useMemo(() => {
    const entrada = state.parcelasEntrada.reduce((s, p) => s + p.valor, 0);
    const financiamento = state.financiamento.reduce((s, p) => s + p.valor, 0);
    const enxoval = state.comodos.reduce((s, c) => s + totalComodo(c), 0);
    return { entrada, financiamento, enxoval, geral: entrada + financiamento + enxoval };
  }, [state]);

  const totalPago = useMemo(() => {
    const entradaPago = state.parcelasEntrada.filter(p => p.pago).reduce((s, p) => s + p.valor, 0);
    const financPago = state.financiamento.filter(p => p.pago).reduce((s, p) => s + p.valor, 0);
    const enxovalComprado = state.comodos.reduce(
      (s, c) => s + c.itens.filter(i => i.comprado).reduce((si, i) => si + i.valorUnitario * i.quantidade, 0),
      0,
    );
    return entradaPago + financPago + enxovalComprado;
  }, [state]);

  const isEmpty = totals.geral === 0;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Total Geral ── */}
      <View style={styles.totalCard}>
        <Text style={styles.totalLabel}>Total Investido no Imóvel</Text>
        <Text style={styles.totalValue}>{fmt(totals.geral)}</Text>
        <View style={styles.totalRow}>
          <View style={styles.totalItem}>
            <Text style={styles.totalItemVal}>{fmtShort(totalPago)}</Text>
            <Text style={styles.totalItemLabel}>Já pago</Text>
          </View>
          <View style={styles.totalDivider} />
          <View style={styles.totalItem}>
            <Text style={[styles.totalItemVal, { color: 'rgba(255,255,255,0.7)' }]}>
              {fmtShort(totals.geral - totalPago)}
            </Text>
            <Text style={styles.totalItemLabel}>A pagar</Text>
          </View>
        </View>
      </View>

      {/* ── Distribuição geral ── */}
      {!isEmpty && (
        <View style={[cardStyles.card, styles.chartCard]}>
          <Text style={styles.chartTitle}>Distribuição por Categoria</Text>
          <DonutChart
            slices={[
              { value: totals.entrada, color: colors.warning, label: 'Entrada' },
              { value: totals.financiamento, color: colors.primary, label: 'Financiamento' },
              { value: totals.enxoval, color: colors.purple, label: 'Enxoval' },
            ]}
            centerLabel={fmtShort(totals.geral)}
            centerSub="total"
          />
        </View>
      )}

      {isEmpty && (
        <View style={styles.emptyHint}>
          <Text style={styles.emptyIcon}>📊</Text>
          <Text style={styles.emptyText}>Nenhum dado cadastrado ainda.</Text>
          <Text style={styles.emptySubText}>
            Adicione parcelas e itens nas outras abas para ver o dashboard.
          </Text>
        </View>
      )}

      {/* ── Seções por módulo ── */}
      {state.parcelasEntrada.length > 0 && (
        <EntradaSection parcelas={state.parcelasEntrada} />
      )}

      {state.financiamento.length > 0 && (
        <FinanciamentoSection parcelas={state.financiamento} />
      )}

      {state.comodos.length > 0 && (
        <EnxovalSection comodos={state.comodos} />
      )}

      <View style={styles.footer} />
    </ScrollView>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: spacing.md,
    gap: spacing.md,
  },
  totalCard: {
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    padding: spacing.lg,
    alignItems: 'center',
  },
  totalLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
  },
  totalValue: {
    color: '#fff',
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    gap: spacing.lg,
  },
  totalItem: {
    alignItems: 'center',
  },
  totalItemVal: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  totalItemLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 11,
    marginTop: 2,
  },
  totalDivider: {
    width: 1,
    height: 32,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  chartCard: {
    gap: spacing.md,
  },
  chartTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  emptyHint: {
    alignItems: 'center',
    padding: spacing.xl,
    gap: spacing.sm,
  },
  emptyIcon: {
    fontSize: 48,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  emptySubText: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
  footer: {
    height: spacing.xl,
  },
});

const cardStyles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.md,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    gap: spacing.sm,
  },
  nextRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginTop: spacing.xs,
  },
  nextLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
  },
  nextVal: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
});

const sectionStyles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  iconBg: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    fontSize: 18,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
});

const pbStyles = StyleSheet.create({
  container: {
    gap: 6,
  },
  track: {
    height: 8,
    backgroundColor: colors.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: {
    height: 8,
    borderRadius: 4,
  },
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  pct: {
    fontSize: 12,
    fontWeight: '700',
  },
});

const statStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  item: {
    flex: 1,
    backgroundColor: colors.bg,
    borderRadius: radius.sm,
    padding: spacing.sm,
    alignItems: 'center',
  },
  value: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  label: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 2,
    textAlign: 'center',
  },
});

const hbarStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  icon: {
    fontSize: 18,
    width: 24,
    textAlign: 'center',
  },
  info: {
    flex: 1,
    gap: 4,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: 13,
    color: colors.text,
    fontWeight: '500',
    flex: 1,
    marginRight: spacing.sm,
  },
  val: {
    fontSize: 13,
    fontWeight: '700',
  },
  track: {
    height: 6,
    backgroundColor: colors.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: {
    height: 6,
    borderRadius: 3,
  },
});

const enxStyles = StyleSheet.create({
  barsContainer: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  barsTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
  },
});
