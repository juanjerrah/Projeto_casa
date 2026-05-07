import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import { Modal, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { colors, radius, spacing } from './theme';

// ─── VencimentoField ─────────────────────────────────────────────────────────
// Composite field: numeric day input + month/year picker → "DD/MM/YYYY"

interface Props {
  value: string; // DD/MM/YYYY or ''
  onChange: (value: string) => void;
}

function baseDate(value: string): Date {
  const [, mesStr, anoStr] = value.split('/');
  const mes = parseInt(mesStr ?? '', 10) - 1;
  const ano = parseInt(anoStr ?? '', 10);
  const now = new Date();
  return new Date(
    isNaN(ano) ? now.getFullYear() : ano,
    isNaN(mes) ? now.getMonth() : mes,
    1,
  );
}

function buildDate(dia: string, ref: Date): string {
  const d = parseInt(dia, 10);
  if (!d || d < 1 || d > 31) return '';
  return `${String(d).padStart(2, '0')}/${String(ref.getMonth() + 1).padStart(2, '0')}/${ref.getFullYear()}`;
}

export default function VencimentoField({ value, onChange }: Props) {
  const dia = value ? (value.split('/')[0] ?? '') : '';
  const mesAnoRef = value ? baseDate(value) : new Date();

  const [showPicker, setShowPicker] = useState(false);
  const [tempDate, setTempDate] = useState<Date>(new Date());

  const mesAnoLabel = `${String(mesAnoRef.getMonth() + 1).padStart(2, '0')}/${mesAnoRef.getFullYear()}`;

  function handleDia(text: string) {
    const digits = text.replace(/\D/g, '').slice(0, 2);
    if (!digits) { onChange(''); return; }
    const d = parseInt(digits, 10);
    if (d < 1 || d > 31) return;
    onChange(buildDate(digits, mesAnoRef));
  }

  function applyPickedDate(date: Date) {
    const currentDia = value ? (value.split('/')[0] ?? '01') : '01';
    onChange(buildDate(currentDia, date));
  }

  function handlePickerChange(_event: DateTimePickerEvent, date?: Date) {
    if (Platform.OS === 'android') {
      setShowPicker(false);
      if (_event.type === 'set' && date) applyPickedDate(date);
      return;
    }
    if (date) setTempDate(date);
  }

  function openPicker() {
    setTempDate(mesAnoRef);
    setShowPicker(true);
  }

  const picker = (
    <DateTimePicker
      value={tempDate}
      mode="date"
      display={Platform.OS === 'ios' ? 'spinner' : 'default'}
      onChange={handlePickerChange}
      locale="pt-BR"
    />
  );

  return (
    <View style={styles.row}>
      <View style={styles.diaWrapper}>
        <TextInput
          style={styles.diaInput}
          value={dia}
          onChangeText={handleDia}
          keyboardType="numeric"
          maxLength={2}
          placeholder="DD"
          placeholderTextColor={colors.textMuted}
        />
        <Text style={styles.diaHint}>dia</Text>
      </View>

      <TouchableOpacity style={styles.mesAnoBtn} onPress={openPicker} activeOpacity={0.7}>
        <Text style={[styles.mesAnoText, !value && styles.placeholder]}>
          {value ? mesAnoLabel : 'Mês / Ano'}
        </Text>
        <Text style={styles.icon}>📅</Text>
      </TouchableOpacity>

      {Platform.OS === 'ios' ? (
        <Modal visible={showPicker} transparent animationType="fade" onRequestClose={() => setShowPicker(false)}>
          <View style={styles.overlay}>
            <View style={styles.sheet}>
              <View style={styles.sheetHeader}>
                <TouchableOpacity onPress={() => setShowPicker(false)}>
                  <Text style={styles.cancelText}>Cancelar</Text>
                </TouchableOpacity>
                <Text style={styles.sheetTitle}>Mês / Ano</Text>
                <TouchableOpacity onPress={() => { applyPickedDate(tempDate); setShowPicker(false); }}>
                  <Text style={styles.confirmText}>Confirmar</Text>
                </TouchableOpacity>
              </View>
              {picker}
            </View>
          </View>
        </Modal>
      ) : (
        showPicker && picker
      )}
    </View>
  );
}

// ─── MesAnoPickerField ────────────────────────────────────────────────────────
// Standalone month/year picker (used in batch creation forms)

interface MesAnoProps {
  value: Date;
  onChange: (date: Date) => void;
  placeholder?: string;
}

export function MesAnoPickerField({ value, onChange, placeholder = 'Mês / Ano' }: MesAnoProps) {
  const [showPicker, setShowPicker] = useState(false);
  const [tempDate, setTempDate] = useState<Date>(value);

  const label = `${String(value.getMonth() + 1).padStart(2, '0')}/${value.getFullYear()}`;

  function handleChange(_event: DateTimePickerEvent, date?: Date) {
    if (Platform.OS === 'android') {
      setShowPicker(false);
      if (_event.type === 'set' && date) onChange(date);
      return;
    }
    if (date) setTempDate(date);
  }

  const picker = (
    <DateTimePicker
      value={tempDate}
      mode="date"
      display={Platform.OS === 'ios' ? 'spinner' : 'default'}
      onChange={handleChange}
      locale="pt-BR"
    />
  );

  return (
    <View>
      <TouchableOpacity
        style={styles.mesAnoBtn}
        onPress={() => { setTempDate(value); setShowPicker(true); }}
        activeOpacity={0.7}
      >
        <Text style={styles.mesAnoText}>{label || placeholder}</Text>
        <Text style={styles.icon}>📅</Text>
      </TouchableOpacity>

      {Platform.OS === 'ios' ? (
        <Modal visible={showPicker} transparent animationType="fade" onRequestClose={() => setShowPicker(false)}>
          <View style={styles.overlay}>
            <View style={styles.sheet}>
              <View style={styles.sheetHeader}>
                <TouchableOpacity onPress={() => setShowPicker(false)}>
                  <Text style={styles.cancelText}>Cancelar</Text>
                </TouchableOpacity>
                <Text style={styles.sheetTitle}>Mês / Ano</Text>
                <TouchableOpacity onPress={() => { onChange(tempDate); setShowPicker(false); }}>
                  <Text style={styles.confirmText}>Confirmar</Text>
                </TouchableOpacity>
              </View>
              {picker}
            </View>
          </View>
        </Modal>
      ) : (
        showPicker && picker
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'stretch' },
  diaWrapper: { width: 76, position: 'relative' },
  diaInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: spacing.md,
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    backgroundColor: colors.bg,
    textAlign: 'center',
  },
  diaHint: {
    position: 'absolute',
    bottom: 5,
    alignSelf: 'center',
    width: '100%',
    textAlign: 'center',
    fontSize: 9,
    color: colors.textMuted,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  mesAnoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.bg,
  },
  mesAnoText: { fontSize: 15, color: colors.text },
  placeholder: { color: colors.textMuted },
  icon: { fontSize: 18 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingBottom: spacing.xl,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sheetTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  cancelText: { fontSize: 15, color: colors.textSecondary, fontWeight: '600' },
  confirmText: { fontSize: 15, color: colors.primary, fontWeight: '700' },
});
