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
import { Comodo, JurosObra, ParcelaEntrada, ParcelaFinanciamento } from '../types';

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
          <Text
            style={[statStyles.value, item.color ? { color: item.color } : undefined]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {item.value}
          </Text>
          <Text style={statStyles.label} numberOfLines={1}>{item.label}</Text>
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
        <Text style={hbarStyles.label} numberOfLines={1}>{label}</Text>
        <View style={hbarStyles.track}>
          <View style={[hbarStyles.fill, { width: `${pct}%`, backgroundColor: color }]} />
        </View>
        <Text style={[hbarStyles.val, { color }]} numberOfLines={1} adjustsFontSizeToFit>
          {fmt(value)}
        </Text>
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
          { label: 'Total', value: fmt(total), color: colors.text },
          { label: 'Pago', value: fmt(pago), color: colors.success },
          { label: 'Pendente', value: fmt(pendente), color: colors.danger },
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
  const amortizadas = parcelas.filter(p => p.amortizada);
  const pagas = parcelas.filter(p => p.pago).length;
  const pendentes = parcelas.filter(p => !p.pago);
  const proxima = pendentes[0] ?? null;
  const saldoDevedor = proxima?.saldoDevedor ?? 0;
  const pct = progressPercent(pagas, parcelas.length);

  // Quanto foi realmente pago: parcelas normais pelo valor cheio, amortizadas pelo valor amortizado
  const totalPago = parcelas
    .filter(p => p.pago)
    .reduce((s, p) => s + (p.amortizada ? p.amortizacao : p.valor), 0);

  // Economia = soma de (valor original − valor amortizado) de cada parcela amortizada
  const valorEconomizado = amortizadas.reduce(
    (s, p) => s + Math.max(0, p.valor - p.amortizacao),
    0,
  );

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
          { label: 'Total Pago', value: fmt(totalPago), color: colors.success },
          { label: 'Saldo Devedor', value: fmt(saldoDevedor), color: colors.danger },
          { label: 'Restantes', value: String(pendentes.length), color: colors.primary },
        ]}
      />
      {valorEconomizado > 0 && (
        <View style={financStyles.economiaCard}>
          <Text style={financStyles.economiaIcon}>💰</Text>
          <View style={financStyles.economiaInfo}>
            <Text style={financStyles.economiaLabel}>
              Economizado com amortizações ({amortizadas.length} parcela{amortizadas.length !== 1 ? 's' : ''})
            </Text>
            <Text style={financStyles.economiaValor}>{fmt(valorEconomizado)}</Text>
          </View>
        </View>
      )}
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

// ─── Juros de Obra section ───────────────────────────────────────────────

function JurosObraSection({ juros, dataEntrega }: { juros: JurosObra[]; dataEntrega: string }) {
  const totalPago = juros.filter(j => j.pago).reduce((s, j) => s + j.valor, 0);
  const totalGeral = juros.reduce((s, j) => s + j.valor, 0);
  const pagoCount = juros.filter(j => j.pago).length;
  const pct = progressPercent(pagoCount, juros.length);
  const entregue = dataEntrega ? new Date() > (() => {
    const [d, m, y] = dataEntrega.split('/').map(Number);
    return new Date(y, m - 1, d);
  })() : false;

  return (
    <View style={cardStyles.card}>
      <SectionHeader icon="🏗️" title="Juros de Obra" color={colors.warning} />
      {entregue ? (
        <View style={jurosStyles.entregueTag}>
          <Text style={jurosStyles.entregueText}>✅ Imóvel entregue — juros encerrados</Text>
        </View>
      ) : dataEntrega ? (
        <Text style={jurosStyles.entregaInfo}>Previsão de entrega: {dataEntrega}</Text>
      ) : null}
      <ProgressBar
        pct={pct}
        color={colors.warning}
        leftLabel={`${pagoCount}/${juros.length} meses pagos`}
        rightLabel={`${pct.toFixed(0)}%`}
      />
      <StatRow
        items={[
          { label: 'Total Geral', value: fmt(totalGeral), color: colors.warning },
          { label: 'Pago', value: fmt(totalPago), color: colors.success },
          { label: 'Pendente', value: fmt(totalGeral - totalPago), color: colors.danger },
        ]}
      />
    </View>
  );
}

// ─── Enxoval section ─────────────────────────────────────────────────────

function EnxovalSection({ comodos }: { comodos: Comodo[] }) {
  const allItens = comodos.flatMap(c => c.itens);
  const itensCotados = allItens.filter(i => i.valorUnitario > 0);
  const semCotacao = allItens.length - itensCotados.length;

  const totalCotado = itensCotados.reduce((s, i) => s + i.valorUnitario * i.quantidade, 0);
  const totalComprado = itensCotados
    .filter(i => i.comprado)
    .reduce((s, i) => s + i.valorUnitario * i.quantidade, 0);
  const compradosCount = allItens.filter(i => i.comprado).length;
  const pct = progressPercent(totalComprado, totalCotado);
  const maxComodo = Math.max(...comodos.map(c => totalComodo(c)), 1);

  const COMODO_COLORS = [
    colors.purple, colors.primary, colors.warning,
    colors.success, colors.danger, '#0891B2', '#BE185D', '#D97706',
  ];

  return (
    <View style={cardStyles.card}>
      <SectionHeader icon="🛋️" title="Enxoval da Casa" color={colors.purple} />

      {semCotacao > 0 && (
        <View style={enxStyles.aCotarBanner}>
          <Text style={enxStyles.aCotarBannerText}>
            ⏳ {semCotacao} {semCotacao === 1 ? 'item ainda' : 'itens ainda'} sem valor definido
          </Text>
        </View>
      )}

      <ProgressBar
        pct={pct}
        color={colors.purple}
        leftLabel={`${compradosCount}/${allItens.length} itens comprados`}
        rightLabel={`${pct.toFixed(0)}% do valor`}
      />
      <StatRow
        items={[
          { label: 'Cotado', value: fmt(totalCotado), color: colors.purple },
          { label: 'Comprado', value: fmt(totalComprado), color: colors.success },
          { label: 'A comprar', value: fmt(totalCotado - totalComprado), color: colors.warning },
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
    const jurosObra = state.jurosObra.reduce((s, j) => s + j.valor, 0);
    return { entrada, financiamento, enxoval, jurosObra, geral: entrada + financiamento + enxoval + jurosObra };
  }, [state]);

  const totalPago = useMemo(() => {
    const entradaPago = state.parcelasEntrada.filter(p => p.pago).reduce((s, p) => s + p.valor, 0);
    const financPago = state.financiamento
      .filter(p => p.pago)
      .reduce((s, p) => s + (p.amortizada ? p.amortizacao : p.valor), 0);
    const enxovalComprado = state.comodos.reduce(
      (s, c) => s + c.itens.filter(i => i.comprado).reduce((si, i) => si + i.valorUnitario * i.quantidade, 0),
      0,
    );
    const jurosPago = state.jurosObra.filter(j => j.pago).reduce((s, j) => s + j.valor, 0);
    return entradaPago + financPago + enxovalComprado + jurosPago;
  }, [state]);

  const isEmpty = totals.geral === 0 && state.jurosObra.length === 0;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Total Geral ── */}
      <View style={styles.totalCard}>
        <Text style={styles.totalLabel}>Total Investido no Imóvel</Text>
        <Text style={styles.totalValue} numberOfLines={1} adjustsFontSizeToFit>
          {fmt(totals.geral)}
        </Text>
        <View style={styles.totalRow}>
          <View style={styles.totalItem}>
            <Text style={styles.totalItemVal} numberOfLines={1} adjustsFontSizeToFit>
              {fmt(totalPago)}
            </Text>
            <Text style={styles.totalItemLabel}>Já pago</Text>
          </View>
          <View style={styles.totalDivider} />
          <View style={styles.totalItem}>
            <Text
              style={[styles.totalItemVal, { color: 'rgba(255,255,255,0.7)' }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {fmt(totals.geral - totalPago)}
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
              { value: totals.jurosObra, color: '#F59E0B', label: 'Juros Obra' },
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

      {state.jurosObra.length > 0 && (
        <JurosObraSection juros={state.jurosObra} dataEntrega={state.dataEntrega} />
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
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.5,
    width: '100%',
    textAlign: 'center',
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    gap: spacing.lg,
  },
  totalItem: {
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },
  totalItemVal: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    width: '100%',
    textAlign: 'center',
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
    minWidth: 0, // permite que o flex item encolha abaixo do conteúdo
  },
  value: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    width: '100%',
    textAlign: 'center',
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
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  icon: {
    fontSize: 18,
    width: 24,
    textAlign: 'center',
    marginTop: 2,
  },
  info: {
    flex: 1,
    gap: 4,
  },
  label: {
    fontSize: 13,
    color: colors.text,
    fontWeight: '500',
  },
  val: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'right',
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

const financStyles = StyleSheet.create({
  economiaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: '#F0FDF4',
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.success,
  },
  economiaIcon: { fontSize: 22 },
  economiaInfo: { flex: 1 },
  economiaLabel: { fontSize: 12, color: colors.success, fontWeight: '600' },
  economiaValor: { fontSize: 16, fontWeight: '800', color: colors.success, marginTop: 2 },
});

const jurosStyles = StyleSheet.create({
  entregueTag: {
    backgroundColor: colors.successLight,
    borderRadius: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  entregueText: { fontSize: 12, color: colors.success, fontWeight: '700' },
  entregaInfo: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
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
  aCotarBanner: {
    backgroundColor: colors.warningLight,
    borderRadius: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  aCotarBannerText: {
    fontSize: 12,
    color: colors.warning,
    fontWeight: '600',
  },
});
