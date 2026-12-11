'use client';

import React, { useEffect, useRef } from 'react';
import {
  CircuitVisualSnapshot,
  EnzymeVisualSnapshot,
  PendulumVisualSnapshot,
  SimulationChartConfig,
  SimulationDataPoint,
  SimulationVisualSnapshot,
  TitrationVisualSnapshot,
} from '@/simulations/core/types';

function PendulumCanvas({ snapshot }: { snapshot: PendulumVisualSnapshot }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const pivotX = width / 2;
    const pivotY = 26;
    const rodPx = 70 + Math.min(snapshot.lengthM, 2.5) * 48;
    const bobRadius = 11 + Math.min(snapshot.massKg, 3.0) * 3.5;
    const bobX = pivotX + rodPx * Math.sin(snapshot.angleRad);
    const bobY = pivotY + rodPx * Math.cos(snapshot.angleRad);

    // Subtle vertical equilibrium line
    ctx.save();
    ctx.strokeStyle = '#cbd5e1';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(pivotX, pivotY + rodPx + 24);
    ctx.stroke();
    ctx.restore();

    // Angle arc indicator
    ctx.save();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const startAngle = Math.PI / 2;
    const currentAngle = Math.PI / 2 - snapshot.angleRad;
    ctx.arc(pivotX, pivotY, 34, Math.min(startAngle, currentAngle), Math.max(startAngle, currentAngle));
    ctx.stroke();
    ctx.restore();

    // Ceiling mount
    ctx.fillStyle = '#334155';
    ctx.fillRect(pivotX - 44, 16, 88, 8);

    // Rod
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(bobX, bobY);
    ctx.stroke();

    // Pivot pin
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 5, 0, Math.PI * 2);
    ctx.fill();

    // Bob shadow + metallic gradient
    const grad = ctx.createRadialGradient(
      bobX - bobRadius * 0.3,
      bobY - bobRadius * 0.3,
      2,
      bobX,
      bobY,
      bobRadius
    );
    grad.addColorStop(0, '#38bdf8');
    grad.addColorStop(1, '#0369a1');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(bobX, bobY, bobRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0c4a6e';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Hud labels
    ctx.fillStyle = '#334155';
    ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
    const angleDeg = ((snapshot.angleRad * 180) / Math.PI).toFixed(1);
    ctx.fillText(`Angle: ${angleDeg} deg`, 14, 24);
    ctx.fillText(`g = ${snapshot.gravity.toFixed(2)} m/s^2`, 14, 42);
    ctx.fillText(snapshot.airDamping ? 'Damping: ON' : 'Damping: OFF', width - 108, 24);
  }, [snapshot]);

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E1EAE4] bg-gradient-to-b from-[#F4F8F6] to-white p-3.5">
      <canvas ref={canvasRef} width={380} height={240} className="w-full max-w-[380px] h-auto" />
    </div>
  );
}

function TitrationSvg({ snapshot }: { snapshot: TitrationVisualSnapshot }) {
  const buretteFillPct = Math.max(0, Math.min(100, ((50 - snapshot.addedVolumeMl) / 50) * 100));
  const liquidLevelY = 128 - (buretteFillPct / 100) * 90;
  const flaskLiquidHeight = 28 + Math.min(snapshot.addedVolumeMl, 50) * 0.45;
  const flaskTopY = 228 - flaskLiquidHeight;

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E1EAE4] bg-gradient-to-b from-[#F4F8F6] to-white p-3.5">
      <svg viewBox="0 0 360 250" className="w-full max-w-[360px] h-auto" role="img" aria-label="Titration Apparatus">
        {/* Ring Stand */}
        <rect x="64" y="16" width="8" height="222" rx="2" fill="#475569" />
        <rect x="44" y="232" width="170" height="8" rx="3" fill="#334155" />
        <rect x="70" y="64" width="66" height="6" rx="2" fill="#64748b" />

        {/* Burette Tube */}
        <rect x="134" y="24" width="18" height="114" rx="3" fill="#ffffff" stroke="#475569" strokeWidth="2" />
        {/* NaOH titrant inside burette */}
        <rect
          x="136"
          y={liquidLevelY}
          width="14"
          height={Math.max(0, 136 - liquidLevelY)}
          fill="#bae6fd"
        />
        {/* Burette graduations */}
        {[40, 58, 76, 94, 112, 130].map((y) => (
          <line key={y} x1="136" y1={y} x2="143" y2={y} stroke="#475569" strokeWidth="1" />
        ))}
        {/* Stopcock & Tip */}
        <rect x="137" y="138" width="12" height="8" rx="1" fill="#0284c7" />
        <polygon points="140,146 146,146 144,160 142,160" fill="#64748b" />

        {/* Falling drop indicator */}
        {snapshot.dropActive && (
          <circle cx="143" cy="171" r="3" fill="#0ea5e9">
            <animate attributeName="cy" values="162;195" dur="0.45s" repeatCount="indefinite" />
          </circle>
        )}

        {/* Erlenmeyer Flask */}
        <clipPath id="flask-clip">
          <path d="M128 172 L158 172 L182 224 Q185 230 177 230 L109 230 Q101 230 104 224 Z" />
        </clipPath>
        <g clipPath="url(#flask-clip)">
          <rect
            x="96"
            y={flaskTopY}
            width="96"
            height={234 - flaskTopY}
            fill={snapshot.flaskColorHex}
            style={{ transition: 'fill 220ms ease, y 200ms ease' }}
          />
        </g>
        <path
          d="M132 162 L132 172 L104 224 Q101 230 109 230 L177 230 Q185 230 182 224 L154 172 L154 162"
          fill="none"
          stroke="#334155"
          strokeWidth="2.2"
        />
        {/* Magnetic Stir Bar */}
        <rect x="135" y="223" width="16" height="4" rx="2" fill={snapshot.stirrerOn ? '#0f172a' : '#94a3b8'}>
          {snapshot.stirrerOn && (
            <animate attributeName="width" values="16;4;16" dur="0.35s" repeatCount="indefinite" />
          )}
        </rect>

        {/* Digital pH Meter Card */}
        <rect x="218" y="34" width="124" height="104" rx="8" fill="#0f172a" />
        <text x="230" y="54" fill="#94a3b8" fontSize="10" fontFamily="sans-serif">
          DIGITAL pH METER
        </text>
        <text x="230" y="84" fill="#38bdf8" fontSize="24" fontWeight="bold" fontFamily="monospace">
          {snapshot.pH.toFixed(2)}
        </text>
        <text x="230" y="106" fill="#e2e8f0" fontSize="10" fontFamily="monospace">
          Added: {snapshot.addedVolumeMl.toFixed(1)} mL
        </text>
        <text x="230" y="122" fill="#a7f3d0" fontSize="10" fontFamily="monospace">
          V_eq: {snapshot.equivalenceVolumeMl.toFixed(1)} mL
        </text>
      </svg>
    </div>
  );
}

function EnzymeCanvas({ snapshot }: { snapshot: EnzymeVisualSnapshot }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Thermal water bath tint based on temperature
    const heatRatio = Math.min(1, Math.max(0, (snapshot.temperatureC - 5) / 75));
    const bathR = Math.round(219 + heatRatio * 34);
    const bathG = Math.round(234 - heatRatio * 40);
    const bathB = Math.round(254 - heatRatio * 90);
    ctx.fillStyle = `rgb(${bathR}, ${bathG}, ${bathB})`;
    ctx.fillRect(28, 70, 150, 145);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 70, 150, 145);

    // Inner catalase flask
    ctx.fillStyle = snapshot.heatShocked || snapshot.nativeFraction < 0.2 ? '#fef3c7' : '#d1fae5';
    ctx.fillRect(58, 96, 90, 102);
    ctx.strokeStyle = '#0f766e';
    ctx.lineWidth = 2;
    ctx.strokeRect(58, 96, 90, 102);

    // Oxygen bubbles proportional to oxygenRateMlPerMin
    const bubbleCount = Math.min(26, Math.round(snapshot.oxygenRateMlPerMin / 2.5));
    ctx.fillStyle = 'rgba(14, 165, 233, 0.72)';
    const phase = (snapshot.totalOxygenMl * 12) % 60;
    for (let i = 0; i < bubbleCount; i += 1) {
      const bx = 68 + ((i * 19) % 70);
      const by = 186 - ((i * 13 + phase) % 82);
      ctx.beginPath();
      ctx.arc(bx, by, 2.5 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }

    // Delivery tube into graduated gas syringe
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(103, 96);
    ctx.lineTo(103, 44);
    ctx.lineTo(222, 44);
    ctx.lineTo(222, 118);
    ctx.stroke();

    // Gas syringe cylinder
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(216, 98, 128, 40);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(216, 98, 128, 40);

    // Syringe plunger moving with collected O2
    const plungerShift = Math.min(92, snapshot.totalOxygenMl * 1.4);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(218, 100, plungerShift, 36);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(218 + plungerShift, 98, 10, 40);
    ctx.fillRect(228 + plungerShift, 115, 28, 6);

    ctx.fillStyle = '#1e293b';
    ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`T = ${snapshot.temperatureC} C  |  pH = ${snapshot.pH.toFixed(1)}`, 28, 30);
    ctx.fillText(`State: ${snapshot.enzymeState}`, 28, 234);
    ctx.fillText(`O2 Syringe: ${snapshot.totalOxygenMl.toFixed(1)} mL`, 216, 160);
  }, [snapshot]);

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E1EAE4] bg-gradient-to-b from-[#F4F8F6] to-white p-3.5">
      <canvas ref={canvasRef} width={380} height={246} className="w-full max-w-[380px] h-auto" />
    </div>
  );
}

function CircuitSvg({ snapshot }: { snapshot: CircuitVisualSnapshot }) {
  const active = snapshot.switchClosed && snapshot.totalCurrentA > 0;
  const wireColor = active ? '#0284c7' : '#94a3b8';

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E1EAE4] bg-gradient-to-b from-[#F4F8F6] to-white p-3.5">
      <svg viewBox="0 0 380 230" className="w-full max-w-[380px] h-auto" role="img" aria-label="DC Circuit Schematic">
        {/* Battery on Left */}
        <line x1="56" y1="60" x2="56" y2="100" stroke={wireColor} strokeWidth="3" />
        <line x1="42" y1="100" x2="70" y2="100" stroke="#0f172a" strokeWidth="4" />
        <line x1="48" y1="112" x2="64" y2="112" stroke="#0f172a" strokeWidth="2.5" />
        <line x1="56" y1="112" x2="56" y2="178" stroke={wireColor} strokeWidth="3" />
        <text x="12" y="109" fill="#0f172a" fontSize="11" fontWeight="bold" fontFamily="monospace">
          {snapshot.voltageV.toFixed(1)}V
        </text>

        {/* Top Wire & Switch */}
        <line x1="56" y1="60" x2="118" y2="60" stroke={wireColor} strokeWidth="3" />
        <circle cx="118" cy="60" r="3.5" fill="#0f172a" />
        <line
          x1="118"
          y1="60"
          x2="152"
          y2={snapshot.switchClosed ? 60 : 42}
          stroke="#0f172a"
          strokeWidth="3"
        />
        <circle cx="152" cy="60" r="3.5" fill="#0f172a" />
        <text x="116" y="34" fill="#475569" fontSize="10" fontFamily="sans-serif">
          {snapshot.switchClosed ? 'Switch: CLOSED' : 'Switch: OPEN'}
        </text>

        {snapshot.circuitMode === 'series' ? (
          <>
            <line x1="152" y1="60" x2="324" y2="60" stroke={wireColor} strokeWidth="3" />
            <line x1="324" y1="60" x2="324" y2="178" stroke={wireColor} strokeWidth="3" />
            <line x1="56" y1="178" x2="324" y2="178" stroke={wireColor} strokeWidth="3" />

            {/* R1 on top branch */}
            <rect x="182" y="47" width="52" height="26" rx="4" fill="#fef3c7" stroke="#b45309" strokeWidth="2" />
            <text x="193" y="64" fill="#78350f" fontSize="11" fontWeight="bold" fontFamily="monospace">
              R1:{snapshot.r1Ohm}Ω
            </text>

            {/* R2 on right branch */}
            <rect x="298" y="96" width="52" height="32" rx="4" fill="#fef3c7" stroke="#b45309" strokeWidth="2" />
            <text x="304" y="116" fill="#78350f" fontSize="11" fontWeight="bold" fontFamily="monospace">
              R2:{snapshot.r2Ohm}Ω
            </text>
          </>
        ) : (
          <>
            <line x1="152" y1="60" x2="310" y2="60" stroke={wireColor} strokeWidth="3" />
            <line x1="56" y1="178" x2="310" y2="178" stroke={wireColor} strokeWidth="3" />

            {/* Parallel Branch 1 */}
            <line x1="210" y1="60" x2="210" y2="178" stroke={wireColor} strokeWidth="3" />
            <rect x="184" y="102" width="52" height="30" rx="4" fill="#fef3c7" stroke="#b45309" strokeWidth="2" />
            <text x="190" y="121" fill="#78350f" fontSize="10.5" fontWeight="bold" fontFamily="monospace">
              R1:{snapshot.r1Ohm}Ω
            </text>
            <text x="186" y="148" fill="#0369a1" fontSize="10" fontFamily="monospace">
              I1={snapshot.i1A.toFixed(2)}A
            </text>

            {/* Parallel Branch 2 */}
            <line x1="310" y1="60" x2="310" y2="178" stroke={wireColor} strokeWidth="3" />
            <rect x="284" y="102" width="52" height="30" rx="4" fill="#fef3c7" stroke="#b45309" strokeWidth="2" />
            <text x="290" y="121" fill="#78350f" fontSize="10.5" fontWeight="bold" fontFamily="monospace">
              R2:{snapshot.r2Ohm}Ω
            </text>
            <text x="286" y="148" fill="#0369a1" fontSize="10" fontFamily="monospace">
              I2={snapshot.i2A.toFixed(2)}A
            </text>
          </>
        )}

        {/* Ammeter badge */}
        <circle cx="118" cy="178" r="17" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
        <text x="105" y="182" fill="#38bdf8" fontSize="10" fontWeight="bold" fontFamily="monospace">
          {snapshot.totalCurrentA.toFixed(2)}A
        </text>
        <text x="56" y="214" fill="#334155" fontSize="11" fontFamily="monospace">
          Mode: {snapshot.circuitMode.toUpperCase()} | R_eq = {snapshot.equivalentResistanceOhm.toFixed(2)} Ω | P = {snapshot.powerW.toFixed(2)} W
        </text>
      </svg>
    </div>
  );
}

function LiveSimulationChart({
  history,
  chart,
}: {
  history: SimulationDataPoint[];
  chart: SimulationChartConfig;
}) {
  const width = 380;
  const height = 210;
  const padLeft = 46;
  const padRight = 16;
  const padTop = 26;
  const padBottom = 34;

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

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

  const toSvgX = (x: number) => padLeft + ((x - minX) / spanX) * plotW;
  const toSvgY = (y: number) => padTop + plotH - ((y - minY) / (maxY - minY)) * plotH;

  const pathD = history
    .map((pt, idx) => {
      const x = toSvgX(Number(pt[chart.xKey] ?? 0)).toFixed(1);
      const y = toSvgY(Number(pt[chart.yKey] ?? 0)).toFixed(1);
      return `${idx === 0 ? 'M' : 'L'} ${x} ${y}`;
    })
    .join(' ');

  const lastPt = history[history.length - 1];

  return (
    <div className="rounded-2xl border border-[#E1EAE4] bg-white p-3.5">
      <div className="mb-1 flex items-center justify-between">
        <p className="text-xs font-semibold text-[#1B2838]">{chart.title}</p>
        <span className="text-[11px] font-mono text-[#6E7F91]">{history.length} pts</span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label={chart.title}>
        {/* Grid lines */}
        {[0, 0.5, 1].map((frac) => {
          const y = padTop + plotH * frac;
          const val = maxY - (maxY - minY) * frac;
          return (
            <g key={frac}>
              <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#e3ece6" strokeWidth="1" />
              <text x={padLeft - 6} y={y + 3} textAnchor="end" fontSize="9.5" fill="#64748b" fontFamily="monospace">
                {val.toFixed(1)}
              </text>
            </g>
          );
        })}

        {/* Axes */}
        <line x1={padLeft} y1={padTop} x2={padLeft} y2={padTop + plotH} stroke="#94a3b8" strokeWidth="1.2" />
        <line x1={padLeft} y1={padTop + plotH} x2={width - padRight} y2={padTop + plotH} stroke="#94a3b8" strokeWidth="1.2" />

        {/* Data Polyline */}
        {history.length > 1 && (
          <path d={pathD} fill="none" stroke="#2E8B68" strokeWidth="2.2" strokeLinejoin="round" />
        )}
        {lastPt && (
          <circle
            cx={toSvgX(Number(lastPt[chart.xKey] ?? 0))}
            cy={toSvgY(Number(lastPt[chart.yKey] ?? 0))}
            r="4"
            fill="#247154"
          />
        )}

        {/* Axis labels */}
        <text
          x={padLeft + plotW / 2}
          y={height - 6}
          textAnchor="middle"
          fontSize="10"
          fill="#475569"
          fontFamily="sans-serif"
        >
          {chart.xLabel}
        </text>
        <text x={padLeft + 4} y={14} fontSize="10" fill="#475569" fontFamily="sans-serif">
          {chart.yLabel}
        </text>
      </svg>
    </div>
  );
}

export function SimulationVisualRenderer({
  snapshot,
  history,
  chart,
}: {
  snapshot: SimulationVisualSnapshot;
  history: SimulationDataPoint[];
  chart?: SimulationChartConfig;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div>
        {snapshot.kind === 'pendulum' && <PendulumCanvas snapshot={snapshot} />}
        {snapshot.kind === 'titration' && <TitrationSvg snapshot={snapshot} />}
        {snapshot.kind === 'enzyme' && <EnzymeCanvas snapshot={snapshot} />}
        {snapshot.kind === 'circuit' && <CircuitSvg snapshot={snapshot} />}
        {snapshot.kind === 'generic' && (
          <div className="flex h-56 flex-col items-center justify-center rounded-2xl border border-[#E1EAE4] bg-[#F8FBF9] p-6 text-center">
            <p className="text-sm font-semibold text-[#1B2838]">{snapshot.title}</p>
            <p className="mt-2 text-2xl font-bold font-mono text-[#2E8B68]">
              {snapshot.primaryMetricValue}
            </p>
            <div className="mt-4 h-2.5 w-full max-w-xs overflow-hidden rounded-full bg-[#E1EAE4]">
              <div
                className="h-full bg-[#2E8B68] transition-all duration-200"
                style={{ width: `${snapshot.progressPct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      <div>
        {chart ? (
          <LiveSimulationChart history={history} chart={chart} />
        ) : (
          <div className="flex h-56 items-center justify-center rounded-2xl border border-dashed border-[#CDDBD2] bg-[#F8FBF9] p-4 text-xs text-[#6E7F91]">
            No time-series chart configured for this experiment.
          </div>
        )}
      </div>
    </div>
  );
}
