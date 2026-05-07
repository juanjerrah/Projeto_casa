import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CurrencyInput, Input, parseCurrencyValue } from './FormField';
import { colors, radius, spacing } from './theme';
import { MesAnoPickerField } from './VencimentoField';
import { uid } from '../utils/uid';

export interface GrupoItem {
  id: string;
  quantidade: string;
  valor: string;
  // campos opcionais — usados quando showVencimento=true
  diaVencimento?: string;
  mesAnoInicio?: Date;
}

export function emptyGrupo(withVencimento = false): GrupoItem {
  return {
    id: uid(),
    quantidade: '',
    valor: '',
    ...(withVencimento ? { diaVencimento: '', mesAnoInicio: new Date() } : {}),
  };
}

interface Props {
  grupos: GrupoItem[];
  onChange: (grupos: GrupoItem[]) => void;
  showVencimento?: boolean;
}

export default function GruposParcelasInput({ grupos, onChange, showVencimento = false }: Props) {
  function updateStr(id: string, field: 'quantidade' | 'valor' | 'diaVencimento', value: string) {
    onChange(grupos.map(g => (g.id === id ? { ...g, [field]: value } : g)));
  }

  function updateDate(id: string, value: Date) {
    onChange(grupos.map(g => (g.id === id ? { ...g, mesAnoInicio: value } : g)));
  }

  function remove(id: string) {
    if (grupos.length === 1) return;
    onChange(grupos.filter(g => g.id !== id));
  }

  const totalQtd = grupos.reduce((s, g) => s + (parseInt(g.quantidade, 10) || 0), 0);
  const totalValor = grupos.reduce((s, g) => {
    return s + (parseInt(g.quantidade, 10) || 0) * parseCurrencyValue(g.valor);
  }, 0);

  return (
    <View style={styles.container}>
      {grupos.map((grupo, index) => (
        <View key={grupo.id} style={styles.grupo}>
          <View style={styles.grupoHeader}>
            <Text style={styles.grupoLabel}>Grupo {index + 1}</Text>
            {grupos.length > 1 && (
              <TouchableOpacity onPress={() => remove(grupo.id)}>
                <Text style={styles.removeText}>Remover</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Qtd × Valor */}
          <View style={styles.qtdValorRow}>
            <View style={styles.qtdWrapper}>
              <Text style={styles.fieldLabel}>Qtd</Text>
              <Input
                value={grupo.quantidade}
                onChangeText={v => updateStr(grupo.id, 'quantidade', v.replace(/\D/g, ''))}
                keyboardType="numeric"
                placeholder="0"
              />
            </View>
            <Text style={styles.times}>×</Text>
            <View style={styles.valorWrapper}>
              <Text style={styles.fieldLabel}>Valor (R$)</Text>
              <CurrencyInput
                value={grupo.valor}
                onChangeValue={v => updateStr(grupo.id, 'valor', v)}
                placeholder="0,00"
              />
            </View>
          </View>

          {/* Vencimento por grupo */}
          {showVencimento && (
            <View style={styles.vencimentoRow}>
              <View style={styles.diaWrapper}>
                <Text style={styles.fieldLabel}>Dia venc.</Text>
                <Input
                  value={grupo.diaVencimento ?? ''}
                  onChangeText={v => {
                    const d = v.replace(/\D/g, '').slice(0, 2);
                    const n = parseInt(d, 10);
                    if (!d || (n >= 1 && n <= 31))
                      updateStr(grupo.id, 'diaVencimento', d);
                  }}
                  keyboardType="numeric"
                  maxLength={2}
                  placeholder="DD"
                />
              </View>
              <View style={styles.mesAnoWrapper}>
                <Text style={styles.fieldLabel}>Mês / Ano início</Text>
                <MesAnoPickerField
                  value={grupo.mesAnoInicio ?? new Date()}
                  onChange={date => updateDate(grupo.id, date)}
                />
              </View>
            </View>
          )}

          {grupo.quantidade && grupo.valor ? (
            <Text style={styles.grupoSubtotal}>
              Subtotal:{' '}
              {((parseInt(grupo.quantidade, 10) || 0) * parseCurrencyValue(grupo.valor))
                .toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </Text>
          ) : null}
        </View>
      ))}

      <TouchableOpacity
        style={styles.addBtn}
        onPress={() => onChange([...grupos, emptyGrupo(showVencimento)])}
      >
        <Text style={styles.addBtnText}>+ Adicionar grupo</Text>
      </TouchableOpacity>

      {totalQtd > 0 && (
        <View style={styles.total}>
          <Text style={styles.totalText}>
            {totalQtd} parcela{totalQtd !== 1 ? 's' : ''} no total
          </Text>
          {totalValor > 0 && (
            <Text style={styles.totalValor}>
              {totalValor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  grupo: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
    backgroundColor: colors.bg,
  },
  grupoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  grupoLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
  },
  removeText: { fontSize: 13, color: colors.danger, fontWeight: '600' },
  qtdValorRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  qtdWrapper: { width: 80, gap: 4 },
  valorWrapper: { flex: 1, gap: 4 },
  fieldLabel: { fontSize: 11, color: colors.textMuted, fontWeight: '600' },
  times: { fontSize: 18, color: colors.textSecondary, fontWeight: '700', marginTop: spacing.md },
  vencimentoRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-end' },
  diaWrapper: { width: 80, gap: 4 },
  mesAnoWrapper: { flex: 1, gap: 4 },
  grupoSubtotal: { fontSize: 12, color: colors.primary, fontWeight: '600', textAlign: 'right' },
  addBtn: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderStyle: 'dashed',
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
  },
  addBtnText: { color: colors.primary, fontWeight: '700', fontSize: 14 },
  total: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  totalText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  totalValor: { fontSize: 14, fontWeight: '800', color: colors.primary },
});
