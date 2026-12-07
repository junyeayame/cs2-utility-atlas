import React from 'react';
import { DUST2_T_SPAWNS, formatSetposCommand, type Dust2SpawnPoint } from '../utils/dust2Spawns';

interface Dust2SpawnOverlayProps {
  mapScale: number;
  isAddMode: boolean;
  onSelectSpawnInAddMode?: (spawn: Dust2SpawnPoint) => void;
}

export const Dust2SpawnOverlay: React.FC<Dust2SpawnOverlayProps> = ({
  mapScale,
  isAddMode,
  onSelectSpawnInAddMode,
}) => {
  const showDetailLabels = mapScale >= 1.5;

  return (
    <svg
      viewBox="0 0 1024 1024"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-label="沙二官方 T 方 15 出生点精确分布层"
    >
      <defs>
        <linearGradient id="tSpawnZoneFill" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.10" />
          <stop offset="62%" stopColor="#38bdf8" stopOpacity="0.10" />
          <stop offset="68%" stopColor="#f5a623" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#f5a623" stopOpacity="0.24" />
        </linearGradient>
      </defs>

      {/* Exact overall T-spawn true footprint bounding frame (all 15 official spawns: x 294..487, y 904..928) */}
      <rect
        x="280"
        y="891"
        width="220"
        height="50"
        rx="6"
        fill="url(#tSpawnZoneFill)"
        stroke="#fbbf24"
        strokeOpacity="0.65"
        strokeWidth="1.4"
        strokeDasharray="5 3"
      />

      {/* Group 1: Left High Plat (T1-T5) */}
      <rect
        x="285"
        y="896"
        width="64"
        height="40"
        rx="4"
        fill="rgba(148,163,184,0.08)"
        stroke="#94a3b8"
        strokeOpacity="0.55"
        strokeWidth="1"
      />

      {/* Group 2: Mid High Plat (T6-T10) */}
      <rect
        x="358"
        y="894"
        width="65"
        height="42"
        rx="4"
        fill="rgba(148,163,184,0.08)"
        stroke="#94a3b8"
        strokeOpacity="0.55"
        strokeWidth="1"
      />

      {/* Group 3: Right Slope Xbox Fast Smoke Zone (T11-T15) */}
      <rect
        x="432"
        y="896"
        width="64"
        height="40"
        rx="4"
        fill="rgba(245,166,35,0.16)"
        stroke="#f5a623"
        strokeOpacity="0.95"
        strokeWidth="1.5"
      />

      {/* Group headers (always clean, extra clear when zoomed in) */}
      <g fontFamily="PingFang SC, Microsoft YaHei, sans-serif" fontWeight="700" textAnchor="middle">
        <text x="317" y="950" fill="#cbd5e1" fontSize={showDetailLabels ? '6.5' : '7.5'}>
          左高台 (1-5)
        </text>
        <text x="390" y="950" fill="#cbd5e1" fontSize={showDetailLabels ? '6.5' : '7.5'}>
          中高台 (6-10)
        </text>
        <text x="464" y="950" fill="#fbbf24" fontSize={showDetailLabels ? '6.5' : '7.5'}>
          右斜坡·快烟区 (11-15)
        </text>
      </g>

      {/* Main precision zone footer caption */}
      <text
        x="390"
        y="961"
        textAnchor="middle"
        fill="#94a3b8"
        fontSize="6"
        fontFamily="PingFang SC, Microsoft YaHei, sans-serif"
      >
        CS2 沙二精确 T 方 15 出生点坐标（橙点 = 右斜坡 Xbox 快烟 4 出生位）
      </text>

      {/* Subtle guideline from Right Slope toward Mid Xbox */}
      <line
        x1="464"
        y1="894"
        x2="486"
        y2="424"
        stroke="#f5a623"
        strokeOpacity="0.28"
        strokeWidth="1.2"
        strokeDasharray="4 5"
      />
      <circle
        cx="489"
        cy="413"
        r="6"
        fill="rgba(203,213,225,0.2)"
        stroke="#e2e8f0"
        strokeOpacity="0.65"
        strokeWidth="1.2"
        strokeDasharray="2 2"
      />
      {showDetailLabels && (
        <text
          x="500"
          y="416"
          fill="#e2e8f0"
          fillOpacity="0.85"
          fontSize="7.5"
          fontWeight="700"
          fontFamily="PingFang SC, Microsoft YaHei, sans-serif"
        >
          Xbox 落点
        </text>
      )}

      {/* Plot all 15 Official Valve CS2 T-Spawn Dots */}
      {DUST2_T_SPAWNS.map((spawn) => {
        const cx = (spawn.x / 100) * 1024;
        const cy = (spawn.y / 100) * 1024;
        const isFast = Boolean(spawn.isXboxFastSpot);

        return (
          <g
            key={spawn.index}
            className={isAddMode ? 'pointer-events-auto cursor-crosshair' : 'pointer-events-none'}
            onClick={(e) => {
              if (!isAddMode || !onSelectSpawnInAddMode) return;
              e.stopPropagation();
              onSelectSpawnInAddMode(spawn);
            }}
          >
            <title>
              {`T${spawn.index}（${spawn.groupLabel}${spawn.xboxSlotName ? ` · ${spawn.xboxSlotName}` : ''}）\n${formatSetposCommand(spawn)}`}
            </title>

            {/* Outer tactical ring for the 4 Xbox fast smoke spawns */}
            {isFast && (
              <circle
                cx={cx}
                cy={cy}
                r="6.2"
                fill="rgba(245,166,35,0.22)"
                stroke="#fbbf24"
                strokeWidth="1.1"
              />
            )}

            {/* Exact player spawn footprint dot */}
            <circle
              cx={cx}
              cy={cy}
              r={isFast ? '3.4' : '2.8'}
              fill={isFast ? '#f5a623' : '#38bdf8'}
              stroke="#070a0f"
              strokeWidth="0.9"
            />

            {/* Spawn index number */}
            {showDetailLabels && (
              <text
                x={cx}
                y={cy + 9.2}
                textAnchor="middle"
                fill={isFast ? '#fde68a' : '#cbd5e1'}
                fontSize="5.4"
                fontWeight="700"
                fontFamily="JetBrains Mono, Consolas, monospace"
              >
                {spawn.index}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
};
