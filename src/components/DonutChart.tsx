import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Circle, G, Svg, Text as SvgText } from 'react-native-svg';
import { colors, spacing } from './theme';

export interface DonutSlice {
  value: number;
  color: string;
  label: string;
}

interface Props {
  slices: DonutSlice[];
  size?: number;
  strokeWidth?: number;
  centerLabel?: string;
  centerSub?: string;
}

export default function DonutChart({
  slices,
  size = 180,
  strokeWidth = 28,
  centerLabel,
  centerSub,
}: Props) {
  const radius = (size - strokeWidth) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * radius;

  const total = slices.reduce((s, sl) => s + sl.value, 0);

  let currentOffset = 0;

  const arcs = slices
    .filter(sl => sl.value > 0)
    .map(sl => {
      const pct = sl.value / total;
      const dash = pct * circumference;
      const gap = circumference - dash;
      const offset = circumference - currentOffset * circumference;
      currentOffset += pct;
      return { ...sl, dash, gap, offset };
    });

  return (
    <View style={styles.wrapper}>
      <Svg width={size} height={size}>
        {/* Background ring */}
        <Circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke={colors.border}
          strokeWidth={strokeWidth}
        />
        <G rotation="-90" origin={`${cx}, ${cy}`}>
          {arcs.map((arc, i) => (
            <Circle
              key={i}
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke={arc.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${arc.dash} ${arc.gap}`}
              strokeDashoffset={arc.offset}
              strokeLinecap="butt"
            />
          ))}
        </G>
        {centerLabel && (
          <SvgText
            x={cx}
            y={cy - 6}
            textAnchor="middle"
            fontSize="14"
            fontWeight="700"
            fill={colors.text}
          >
            {centerLabel}
          </SvgText>
        )}
        {centerSub && (
          <SvgText
            x={cx}
            y={cy + 12}
            textAnchor="middle"
            fontSize="10"
            fill={colors.textSecondary}
          >
            {centerSub}
          </SvgText>
        )}
      </Svg>

      <View style={styles.legend}>
        {slices
          .filter(sl => sl.value > 0)
          .map((sl, i) => {
            const pct = total > 0 ? ((sl.value / total) * 100).toFixed(1) : '0';
            return (
              <View key={i} style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: sl.color }]} />
                <View>
                  <Text style={styles.legendLabel}>{sl.label}</Text>
                  <Text style={[styles.legendPct, { color: sl.color }]}>{pct}%</Text>
                </View>
              </View>
            );
          })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  legend: {
    flex: 1,
    gap: spacing.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    fontSize: 13,
    color: colors.text,
    fontWeight: '600',
  },
  legendPct: {
    fontSize: 12,
    fontWeight: '700',
  },
});
