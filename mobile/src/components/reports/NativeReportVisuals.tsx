import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import { COLORS, RADIUS, SPACING } from '../../theme/tokens';
import { LabSubject } from '../../types/api';

export function NativeScoreTrendChart({
  data,
}: {
  data: Array<{
    submissionId: string;
    date: string;
    experimentTitle: string;
    subject: LabSubject;
    score: number;
    maxScore: number;
  }>;
}) {
  if (data.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>
          No graded assessments yet. Scores appear once a teacher reviews your lab reports.
        </Text>
      </View>
    );
  }

  const width = 330;
  const height = 165;
  const padL = 34;
  const padR = 16;
  const padT = 18;
  const padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const pctPoints = data.map((d) => ({
    ...d,
    pct: d.maxScore > 0 ? Math.min(100, Math.round((d.score / d.maxScore) * 100)) : d.score,
  }));

  const xPos = (i: number) =>
    pctPoints.length === 1 ? padL + plotW / 2 : padL + (i / (pctPoints.length - 1)) * plotW;
  const yPos = (pct: number) => padT + plotH - (pct / 100) * plotH;

  const pathD = pctPoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xPos(i).toFixed(1)} ${yPos(pt.pct).toFixed(1)}`)
    .join(' ');

  return (
    <Svg width="100%" height={165} viewBox={`0 0 ${width} ${height}`}>
      {[0, 50, 100].map((tick) => {
        const y = yPos(tick);
        return (
          <G key={tick}>
            <Line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#e2e8f0" strokeWidth={1} />
            <SvgText x={padL - 5} y={y + 3} textAnchor="end" fontSize={9.5} fill="#64748b">
              {`${tick}%`}
            </SvgText>
          </G>
        );
      })}
      {pctPoints.length > 1 ? (
        <Path d={pathD} fill="none" stroke="#0284c7" strokeWidth={2.5} />
      ) : null}
      {pctPoints.map((pt, i) => (
        <G key={pt.submissionId}>
          <Circle cx={xPos(i)} cy={yPos(pt.pct)} r={4.5} fill="#0369a1" stroke="#ffffff" strokeWidth={1.5} />
          <SvgText x={xPos(i)} y={yPos(pt.pct) - 8} textAnchor="middle" fontSize={9} fontWeight="bold" fill="#0f172a">
            {`${pt.pct}%`}
          </SvgText>
        </G>
      ))}
      <SvgText x={padL} y={height - 6} fontSize={9.5} fill="#64748b">
        {pctPoints[0].date}
      </SvgText>
      {pctPoints.length > 1 ? (
        <SvgText x={width - padR} y={height - 6} textAnchor="end" fontSize={9.5} fill="#64748b">
          {pctPoints[pctPoints.length - 1].date}
        </SvgText>
      ) : null}
    </Svg>
  );
}

export function NativeSubjectPerformanceBars({
  items,
}: {
  items: Array<{
    subject: LabSubject;
    totalRuns: number;
    completedRuns: number;
    avgScore?: number | null;
  }>;
}) {
  if (items.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>No subject metrics recorded for the selected filters.</Text>
      </View>
    );
  }

  return (
    <View style={styles.barList}>
      {items.map((row) => {
        const rate = row.totalRuns > 0 ? Math.round((row.completedRuns / row.totalRuns) * 100) : 0;
        return (
          <View key={row.subject} style={styles.barItem}>
            <View style={styles.barTop}>
              <Text style={styles.barSubject}>{row.subject}</Text>
              <Text style={styles.barMeta}>
                {row.completedRuns}/{row.totalRuns} ({rate}%)
                {row.avgScore !== null && row.avgScore !== undefined
                  ? ` · Avg ${row.avgScore}%`
                  : ''}
              </Text>
            </View>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, { width: `${rate}%` }]} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.bg,
    padding: SPACING.lg,
  },
  emptyText: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  barList: {
    gap: SPACING.md,
  },
  barItem: {
    gap: 4,
  },
  barTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  barSubject: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'capitalize',
    color: COLORS.text,
  },
  barMeta: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  barTrack: {
    height: 9,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceMuted,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primary,
  },
});
