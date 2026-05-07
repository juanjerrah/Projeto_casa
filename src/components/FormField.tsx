import React from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from 'react-native';
import { colors, radius, spacing } from './theme';

export function formatCurrencyValue(value: number): string {
  return value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function parseCurrencyValue(formatted: string): number {
  return parseFloat(formatted.replace(/\./g, '').replace(',', '.')) || 0;
}

interface FormFieldProps {
  label?: string;
  error?: string;
  children: React.ReactNode;
}

export function FormField({ label, error, children }: FormFieldProps) {
  return (
    <View style={styles.field}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      {children}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export function Input(props: TextInputProps) {
  return (
    <TextInput
      style={[styles.input, props.multiline && styles.inputMultiline]}
      placeholderTextColor={colors.textMuted}
      {...props}
    />
  );
}

interface CurrencyInputProps {
  value: string;
  onChangeValue: (formatted: string) => void;
  placeholder?: string;
}

export function CurrencyInput({ value, onChangeValue, placeholder = '0,00' }: CurrencyInputProps) {
  function handleChange(text: string) {
    const digits = text.replace(/\D/g, '');
    if (!digits) {
      onChangeValue('');
      return;
    }
    const formatted = (parseInt(digits, 10) / 100).toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    onChangeValue(formatted);
  }

  return (
    <TextInput
      style={styles.input}
      value={value}
      onChangeText={handleChange}
      keyboardType="numeric"
      placeholderTextColor={colors.textMuted}
      placeholder={placeholder}
    />
  );
}

interface ToggleSwitchProps {
  value: boolean;
  onToggle: () => void;
  labelOn: string;
  labelOff: string;
}

export function ToggleSwitch({ value, onToggle, labelOn, labelOff }: ToggleSwitchProps) {
  return (
    <TouchableOpacity
      style={[styles.toggle, value ? styles.toggleOn : styles.toggleOff]}
      onPress={onToggle}
    >
      <View style={styles.thumb} />
      <Text style={[styles.toggleLabel, { color: value ? colors.card : colors.textSecondary }]}>
        {value ? labelOn : labelOff}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  field: {
    marginBottom: spacing.md,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: spacing.md,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.bg,
  },
  inputMultiline: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  error: {
    color: colors.danger,
    fontSize: 12,
    marginTop: spacing.xs,
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    padding: spacing.sm,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  toggleOn: {
    backgroundColor: colors.success,
  },
  toggleOff: {
    backgroundColor: colors.border,
  },
  thumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.card,
  },
  toggleLabel: {
    fontWeight: '600',
    fontSize: 14,
  },
});
