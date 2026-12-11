import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  G,
  Line,
  Path,
  Polygon,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import {
  CircuitVisualSnapshot,
  EnzymeVisualSnapshot,
  PendulumVisualSnapshot,
  SimulationChartConfig,
  SimulationDataPoint,
  SimulationVisualSnapshot,
  TitrationVisualSnapshot,
} from '../../simulations/core/types';
import { COLORS, RADIUS, SPACING } from '../../theme/tokens';

function PendulumSvg({ snapshot }: { snapshot: PendulumVisualSnapshot }) {
  const width = 340;
  const height = 215;
  const pivotX = width / 2;
  const pivotY = 24;
  const rodPx = 64 + Math.min(snapshot.lengthM, 2.5) * 44;
  const bobRadius = 10 + Math.min(snapshot.massKg, 3.0) * 3.2;
  const bobX = pivotX + rodPx * Math.sin(snapshot.angleRad);
  const bobY = pivotY + rodPx * Math.cos(snapshot.angleRad);
  const angleDeg = ((snapshot.angleRad * 180) / Math.PI).toFixed(1);

  return (
    <View style={styles.visualBox}>
      <Svg width="100%" height={215} viewBox={`0 0 ${width} ${height}`}>
        <Line
          x1={pivotX}
          y1={pivotY}
          x2={pivotX}
          y2={pivotY + rodPx + 20}
          stroke="#cbd5e1"
          strokeWidth={1.5}
          strokeDasharray="4 4"
        />
        <Rect x={pivotX - 40} y={14} width={80} height={8} rx={2} fill="#334155" />
        <Line x1={pivotX} y1={pivotY} x2={bobX} y2={bobY} stroke="#1e293b" strokeWidth={2.5} />
        <Circle cx={pivotX} cy={pivotY} r={4.5} fill="#0f172a" />
        <Circle cx={bobX} cy={bobY} r={bobRadius} fill="#0284c7" stroke="#0c4a6e" strokeWidth={1.5} />
        <SvgText x={10} y={20} fill="#334155" fontSize={11}>
          {`θ: ${angleDeg}°`}
        </SvgText>
        <SvgText x={10} y={36} fill="#334155" fontSize={11}>
          {`g = ${snapshot.gravity.toFixed(2)} m/s²`}
        </SvgText>
        <SvgText x={width - 88} y={20} fill="#334155" fontSize={11}>
          {snapshot.airDamping ? 'Damped' : 'Undamped'}
        </SvgText>
      </Svg>
    </View>
  );
}

function TitrationSvg({ snapshot }: { snapshot: TitrationVisualSnapshot }) {
  const buretteFillPct = Math.max(0, Math.min(100, ((50 - snapshot.addedVolumeMl) / 50) * 100));
  const liquidLevelY = 126 - (buretteFillPct / 100) * 88;
  const flaskLiquidHeight = 26 + Math.min(snapshot.addedVolumeMl, 50) * 0.44;
  const flaskTopY = 218 - flaskLiquidHeight;

  return (
    <View style={styles.visualBox}>
      <Svg width="100%" height={225} viewBox="0 0 340 235">
        <Defs>
          <ClipPath id="flaskClip">
            <Path d="M118 164 L148 164 L172 214 Q175 220 167 220 L99 220 Q91 220 94 214 Z" />
          </ClipPath>
        </Defs>
        {/* Stand */}
        <Rect x={54} y={14} width={7} height={212} rx={2} fill="#475569" />
        <Rect x={36} y={222} width={158} height={7} rx={3} fill="#334155" />
        <Rect x={60} y={60} width={64} height={5} rx={2} fill="#64748b" />

        {/* Burette */}
        <Rect x={124} y={22} width={18} height={110} rx={3} fill="#ffffff" stroke="#475569" strokeWidth={2} />
        <Rect
          x={126}
          y={liquidLevelY}
          width={14}
          height={Math.max(0, 130 - liquidLevelY)}
          fill="#bae6fd"
        />
        <Rect x={127} y={132} width={12} height={8} rx={1} fill="#0284c7" />
        <Polygon points="130,140 136,140 134,154 132,154" fill="#64748b" />

        {snapshot.dropActive ? <Circle cx={133} cy={166} r={3} fill="#0ea5e9" /> : null}

        {/* Flask liquid */}
        <G clipPath="url(#flaskClip)">
          <Rect
            x={88}
            y={flaskTopY}
            width={92}
            height={Math.max(0, 224 - flaskTopY)}
            fill={snapshot.flaskColorHex}
          />
        </G>
        <Path
          d="M122 154 L122 164 L94 214 Q91 220 99 220 L167 220 Q175 220 172 214 L144 164 L144 154"
          fill="none"
          stroke="#334155"
          strokeWidth={2}
        />
        <Rect
          x={125}
          y={213}
          width={16}
          height={4}
          rx={2}
          fill={snapshot.stirrerOn ? '#0f172a' : '#94a3b8'}
        />

        {/* Digital pH readout card */}
        <Rect x={202} y={30} width={126} height={102} rx={8} fill="#0f172a" />
        <SvgText x={212} y={50} fill="#94a3b8" fontSize={9.5}>
          DIGITAL pH METER
        </SvgText>
        <SvgText x={212} y={80} fill="#38bdf8" fontSize={23} fontWeight="bold">
          {snapshot.pH.toFixed(2)}
        </SvgText>
        <SvgText x={212} y={102} fill="#e2e8f0" fontSize={10}>
          {`Added: ${snapshot.addedVolumeMl.toFixed(1)} mL`}
        </SvgText>
        <SvgText x={212} y={118} fill="#a7f3d0" fontSize={10}>
          {`V_eq: ${snapshot.equivalenceVolumeMl.toFixed(1)} mL`}
        </SvgText>
      </Svg>
    </View>
  );
}

function EnzymeSvg({ snapshot }: { snapshot: EnzymeVisualSnapshot }) {
  const heatRatio = Math.min(1, Math.max(0, (snapshot.temperatureC - 5) / 75));
  const bathR = Math.round(219 + heatRatio * 34);
  const bathG = Math.round(234 - heatRatio * 40);
  const bathB = Math.round(254 - heatRatio * 90);
  const bathFill = `rgb(${bathR}, ${bathG}, ${bathB})`;
  const flaskFill = snapshot.heatShocked || snapshot.nativeFraction < 0.2 ? '#fef3c7' : '#d1fae5';
  const bubbleCount = Math.min(16, Math.round(snapshot.oxygenRateMlPerMin / 4));
  const phase = (snapshot.totalOxygenMl * 12) % 54;
  const plungerShift = Math.min(82, snapshot.totalOxygenMl * 1.25);

  return (
    <View style={styles.visualBox}>
      <Svg width="100%" height={225} viewBox="0 0 340 235">
        <SvgText x={16} y={24} fill="#1e293b" fontSize={11}>
          {`T = ${snapshot.temperatureC}°C  |  pH = ${snapshot.pH.toFixed(1)}`}
        </SvgText>
        <Rect x={20} y={62} width={136} height={134} fill={bathFill} stroke="#64748b" strokeWidth={2} />
        <Rect x={46} y={86} width={84} height={96} fill={flaskFill} stroke="#0f766e" strokeWidth={2} />

        {Array.from({ length: bubbleCount }).map((_, idx) => {
          const cx = 56 + ((idx * 17) % 64);
          const cy = 172 - ((idx * 13 + phase) % 74);
          return <Circle key={idx} cx={cx} cy={cy} r={2.4 + (idx % 2)} fill="#0ea5e9" opacity={0.75} />;
        })}

        {/* Delivery tube */}
        <Path d="M 88 86 L 88 38 L 200 38 L 200 106" fill="none" stroke="#334155" strokeWidth={2.5} />

        {/* Gas Syringe */}
        <Rect x={192} y={88} width={120} height={36} fill="#f8fafc" stroke="#334155" strokeWidth={2} />
        <Rect x={194} y={90} width={plungerShift} height={32} fill="#bae6fd" />
        <Rect x={194 + plungerShift} y={88} width={8} height={36} fill="#0f172a" />

        <SvgText x={192} y={146} fill="#1e293b" fontSize={11}>
          {`O₂: ${snapshot.totalOxygenMl.toFixed(1)} mL`}
        </SvgText>
        <SvgText x={20} y={218} fill="#334155" fontSize={11}>
          {`State: ${snapshot.enzymeState}`}
        </SvgText>
      </Svg>
    </View>
  );
}

function CircuitSvg({ snapshot }: { snapshot: CircuitVisualSnapshot }) {
  const active = snapshot.switchClosed && snapshot.totalCurrentA > 0;
  const wireColor = active ? '#0284c7' : '#94a3b8';

  return (
    <View style={styles.visualBox}>
      <Svg width="100%" height={215} viewBox="0 0 360 220">
        {/* Battery */}
        <Line x1={52} y1={56} x2={52} y2={96} stroke={wireColor} strokeWidth={3} />
        <Line x1={38} y1={96} x2={66} y2={96} stroke="#0f172a" strokeWidth={4} />
        <Line x1={44} y1={108} x2={60} y2={108} stroke="#0f172a" strokeWidth={2.5} />
        <Line x1={52} y1={108} x2={52} y2={172} stroke={wireColor} strokeWidth={3} />
        <SvgText x={10} y={104} fill="#0f172a" fontSize={11} fontWeight="bold">
          {`${snapshot.voltageV.toFixed(1)}V`}
        </SvgText>

        {/* Switch */}
        <Line x1={52} y1={56} x2={112} y2={56} stroke={wireColor} strokeWidth={3} />
        <Circle cx={112} cy={56} r={3.5} fill="#0f172a" />
        <Line
          x1={112}
          y1={56}
          x2={146}
          y2={snapshot.switchClosed ? 56 : 38}
          stroke="#0f172a"
          strokeWidth={3}
        />
        <Circle cx={146} cy={56} r={3.5} fill="#0f172a" />
        <SvgText x={108} y={30} fill="#475569" fontSize={10}>
          {snapshot.switchClosed ? 'CLOSED' : 'OPEN'}
        </SvgText>

        {snapshot.circuitMode === 'series' ? (
          <>
            <Line x1={146} y1={56} x2={312} y2={56} stroke={wireColor} strokeWidth={3} />
            <Line x1={312} y1={56} x2={312} y2={172} stroke={wireColor} strokeWidth={3} />
            <Line x1={52} y1={172} x2={312} y2={172} stroke={wireColor} strokeWidth={3} />
            <Rect x={176} y={43} width={52} height={26} rx={4} fill="#fef3c7" stroke="#b45309" strokeWidth={2} />
            <SvgText x={183} y={60} fill="#78350f" fontSize={10.5} fontWeight="bold">
              {`R1:${snapshot.r1Ohm}Ω`}
            </SvgText>
            <Rect x={286} y={92} width={52} height={30} rx={4} fill="#fef3c7" stroke="#b45309" strokeWidth={2} />
            <SvgText x={293} y={111} fill="#78350f" fontSize={10.5} fontWeight="bold">
              {`R2:${snapshot.r2Ohm}Ω`}
            </SvgText>
          </>
        ) : (
          <>
            <Line x1={146} y1={56} x2={298} y2={56} stroke={wireColor} strokeWidth={3} />
            <Line x1={52} y1={172} x2={298} y2={172} stroke={wireColor} strokeWidth={3} />
            <Line x1={202} y1={56} x2={202} y2={172} stroke={wireColor} strokeWidth={3} />
            <Rect x={176} y={96} width={52} height={28} rx={4} fill="#fef3c7" stroke="#b45309" strokeWidth={2} />
            <SvgText x={182} y={114} fill="#78350f" fontSize={10} fontWeight="bold">
              {`R1:${snapshot.r1Ohm}Ω`}
            </SvgText>
            <Line x1={298} y1={56} x2={298} y2={172} stroke={wireColor} strokeWidth={3} />
            <Rect x={272} y={96} width={52} height={28} rx={4} fill="#fef3c7" stroke="#b45309" strokeWidth={2} />
            <SvgText x={278} y={114} fill="#78350f" fontSize={10} fontWeight="bold">
              {`R2:${snapshot.r2Ohm}Ω`}
            </SvgText>
          </>
        )}

        <Circle cx={112} cy={172} r={17} fill="#0f172a" stroke="#38bdf8" strokeWidth={2} />
        <SvgText x={97} y={176} fill="#38bdf8" fontSize={9.5} fontWeight="bold">
          {`${snapshot.totalCurrentA.toFixed(2)}A`}
        </SvgText>
        <SvgText x={24} y={208} fill="#334155" fontSize={10.5}>
          {`${snapshot.circuitMode.toUpperCase()} | R_eq = ${snapshot.equivalentResistanceOhm.toFixed(2)} Ω | P = ${snapshot.powerW.toFixed(2)} W`}
        </SvgText>
      </Svg>
    </View>
  );
}

function LiveSimulationChart({
  history,
  chart,
}: {
  history: SimulationDataPoint[];
  chart: SimulationChartConfig;
}) {
  const width = 340;
  const height = 185;
  const padL = 42;
  const padR = 14;
  const padT = 22;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const xs = history.map((pt) => Number(pt[chart.xKey] ?? 0));
  const ys = history.map((pt) => Number(pt[chart.yKey] ?? 0));

  const minX = xs.length ? Math.min(...xs) : 0;
  const maxX = xs.length ? Math.max(...xs) : 10;
  const spanX = Math.max(0.5, maxX - minX);

  const rawMinY = ys.length ? Math.min(...ys) : 0;
  const rawMaxY = ys.length ? Math.max(...ys) : 10;
  const spanY = Math.max(1, rawMaxY - rawMinY);
  const minY = rawMinY - spanY * 0.1;
  const maxY = rawMaxY + spanY * 0.1;

  const toX = (x: number) => padL + ((x - minX) / spanX) * plotW;
  const toY = (y: number) => padT + plotH - ((y - minY) / (maxY - minY)) * plotH;

  const pathD = history
    .map((pt, idx) => {
      const x = toX(Number(pt[chart.xKey] ?? 0)).toFixed(1);
      const y = toY(Number(pt[chart.yKey] ?? 0)).toFixed(1);
      return `${idx === 0 ? 'M' : 'L'} ${x} ${y}`;
    })
    .join(' ');

  const lastPt = history[history.length - 1];

  return (
    <View style={styles.chartBox}>
      <View style={styles.chartHeader}>
        <Text style={styles.chartTitle}>{chart.title}</Text>
        <Text style={styles.chartPts}>{history.length} pts</Text>
      </View>
      <Svg width="100%" height={185} viewBox={`0 0 ${width} ${height}`}>
        {[0, 0.5, 1].map((frac) => {
          const y = padT + plotH * frac;
          const val = maxY - (maxY - minY) * frac;
          return (
            <G key={frac}>
              <Line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#e2e8f0" strokeWidth={1} />
              <SvgText x={padL - 5} y={y + 3} textAnchor="end" fontSize={9.5} fill="#64748b">
                {val.toFixed(1)}
              </SvgText>
            </G>
          );
        })}

        <Line x1={padL} y1={padTopOr(padT)} x2={padL} y2={padT + plotH} stroke="#94a3b8" strokeWidth={1.2} />
        <Line x1={padL} y1={padT + plotH} x2={width - padR} y2={padT + plotH} stroke="#94a3b8" strokeWidth={1.2} />

        {history.length > 1 ? (
          <Path d={pathD} fill="none" stroke="#0284c7" strokeWidth={2.2} />
        ) : null}
        {lastPt ? (
          <Circle
            cx={toX(Number(lastPt[chart.xKey] ?? 0))}
            cy={toY(Number(lastPt[chart.yKey] ?? 0))}
            r={4}
            fill="#0369a1"
          />
        ) : null}

        <SvgText x={padL + plotW / 2} y={height - 6} textAnchor="middle" fontSize={9.5} fill="#475569">
          {chart.xLabel}
        </SvgText>
        <SvgText x={padL + 4} y={13} fontSize={9.5} fill="#475569">
          {chart.yLabel}
        </SvgText>
      </Svg>
    </View>
  );
}

function padTopOr(val: number) {
  return val;
}

export function NativeSimulationVisuals({
  snapshot,
  history,
  chart,
}: {
  snapshot: SimulationVisualSnapshot;
  history: SimulationDataPoint[];
  chart?: SimulationChartConfig;
}) {
  return (
    <View style={styles.wrapper}>
      {snapshot.kind === 'pendulum' ? <PendulumSvg snapshot={snapshot} /> : null}
      {snapshot.kind === 'titration' ? <TitrationSvg snapshot={snapshot} /> : null}
      {snapshot.kind === 'enzyme' ? <EnzymeSvg snapshot={snapshot} /> : null}
      {snapshot.kind === 'circuit' ? <CircuitSvg snapshot={snapshot} /> : null}
      {snapshot.kind === 'generic' ? (
        <View style={styles.genericBox}>
          <Text style={styles.genericTitle}>{snapshot.title}</Text>
          <Text style={styles.genericMetric}>{snapshot.primaryMetricValue}</Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${snapshot.progressPct}%` }]} />
          </View>
        </View>
      ) : null}

      {chart ? <LiveSimulationChart history={history} chart={chart} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: SPACING.md,
  },
  visualBox: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
    padding: SPACING.sm,
  },
  chartBox: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  chartTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    flex: 1,
  },
  chartPts: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  genericBox: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
    padding: SPACING.xl,
    alignItems: 'center',
    gap: SPACING.sm,
  },
  genericTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  genericMetric: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  progressTrack: {
    width: '100%',
    height: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.border,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
  },
});
