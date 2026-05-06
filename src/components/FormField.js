import React from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { colors, radius, spacing } from './theme';

export function FormField({ label, error, children }) {
  return (
    <View style={styles.field}>
      {label && <Text style={styles.label}>{label}</Text>}
      {children}
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

export function Input({ style, ...props }) {
  return <TextInput style={[styles.input, style]} placeholderTextColor={colors.textMuted} {...props} />;
}

export function ToggleSwitch({ value, onToggle, labelOn, labelOff }) {
  return (
    <TouchableOpacity
      style={[styles.toggle, value ? styles.toggleOn : styles.toggleOff]}
      onPress={onToggle}
    >
      <View style={[styles.thumb, value ? styles.thumbOn : styles.thumbOff]} />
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
  thumbOn: {},
  thumbOff: {},
  toggleLabel: {
    fontWeight: '600',
    fontSize: 14,
  },
});
