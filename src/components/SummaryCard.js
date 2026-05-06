import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from './theme';

export default function SummaryCard({ items }) {
  return (
    <View style={styles.row}>
      {items.map((item, i) => (
        <View key={i} style={[styles.card, { backgroundColor: item.bgColor || colors.primaryLight }]}>
          <Text style={[styles.value, { color: item.color || colors.primary }]}>{item.value}</Text>
          <Text style={styles.label}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  card: {
    flex: 1,
    minWidth: 100,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
  },
  value: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 2,
  },
  label: {
    fontSize: 11,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
