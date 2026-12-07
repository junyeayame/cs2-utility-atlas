import React from 'react';
import {
  ANCIENT_CT_SPAWNS,
  ANCIENT_T_SPAWNS,
  formatAncientSetpos,
  type AncientSpawnPoint,
} from '../utils/ancientSpawns';

interface AncientSpawnOverlayProps {
  mapScale: number;
  isAddMode: boolean;
  onSelectSpawnInAddMode?: (spawn: AncientSpawnPoint) => void;
}

export const AncientSpawnOverlay: React.FC<AncientSpawnOverlayProps> = ({
  mapScale,
  isAddMode,
  onSelectSpawnInAddMode,
}) => {
  const showDetailNumbers = mapScale >= 1.45;

  const renderSpawnGroup = (
    spawns: AncientSpawnPoint[],
    accent: { fill: string; stroke: string; text: string; ring: string }
  ) =>
    spawns.map((spawn) => {
      const cx = (spawn.x / 100) * 1024;
      const cy = (spawn.y / 100) * 1024;
      return (
        <g
          key={spawn.id}
          className={isAddMode ? 'pointer-events-auto cursor-crosshair' : 'pointer-events-none'}
          onClick={(e) => {
            if (!isAddMode || !onSelectSpawnInAddMode) return;
            e.stopPropagation();
            onSelectSpawnInAddMode(spawn);
          }}
        >
          <title>
            {`${spawn.label}（${spawn.positionHint}）\n${formatAncientSetpos(spawn)}`}
          </title>

          <circle
            cx={cx}
            cy={cy}
            r="5.8"
            fill={accent.ring}
            stroke={accent.stroke}
            strokeWidth="1.05"
          />
          <circle
            cx={cx}
            cy={cy}
            r="3.1"
            fill={accent.fill}
            stroke="#070a0f"
            strokeWidth="0.9"
          />

          {showDetailNumbers && (
            <text
              x={cx}
              y={spawn.side === 'CT' ? cy + 10.2 : cy + 9.6}
              textAnchor="middle"
              fill={accent.text}
              fontSize="5.4"
              fontWeight="700"
              fontFamily="JetBrains Mono, Consolas, monospace"
            >
              {spawn.index}
            </text>
          )}
        </g>
      );
    });

  return (
    <svg
      viewBox="0 0 1024 1024"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-label="遗迹官方 T 方与 CT 方出生点精确分布层"
    >
      {/* ===================== CT SPAWN ZONE (TOP) ===================== */}
      <rect
        x="473"
        y="74"
        width="94"
        height="36"
        rx="6"
        fill="rgba(56, 189, 248, 0.14)"
        stroke="#38bdf8"
        strokeOpacity="0.9"
        strokeWidth="1.4"
        strokeDasharray="4 3"
      />
      <text
        x="520"
        y="67"
        textAnchor="middle"
        fill="#7dd3fc"
        fontSize={showDetailNumbers ? '6.8' : '8.5'}
        fontWeight="700"
        fontFamily="PingFang SC, Microsoft YaHei, sans-serif"
      >
        CT 出生点 (1-5 · 左A右B)
      </text>

      {renderSpawnGroup(ANCIENT_CT_SPAWNS, {
        fill: '#38bdf8',
        stroke: '#7dd3fc',
        text: '#bae6fd',
        ring: 'rgba(56, 189, 248, 0.22)',
      })}

      {/* ===================== T SPAWN ZONE (BOTTOM - YELLOW) ===================== */}
      <rect
        x="459"
        y="864"
        width="81"
        height="42"
        rx="6"
        fill="rgba(250, 204, 21, 0.16)"
        stroke="#facc15"
        strokeOpacity="0.95"
        strokeWidth="1.4"
        strokeDasharray="4 3"
      />
      <text
        x="499.5"
        y="918"
        textAnchor="middle"
        fill="#fde047"
        fontSize={showDetailNumbers ? '6.8' : '8.5'}
        fontWeight="700"
        fontFamily="PingFang SC, Microsoft YaHei, sans-serif"
      >
        T 出生点 (1-5 · 左A右B)
      </text>
      {showDetailNumbers && (
        <text
          x="499.5"
          y="927"
          textAnchor="middle"
          fill="#fef08a"
          fillOpacity="0.85"
          fontSize="5.4"
          fontFamily="PingFang SC, Microsoft YaHei, sans-serif"
        >
          前排 T2/T4 · 后排 T1/T3/T5（插针模式下点击圆点可吸附）
        </text>
      )}

      {renderSpawnGroup(ANCIENT_T_SPAWNS, {
        fill: '#facc15',
        stroke: '#fde047',
        text: '#fef08a',
        ring: 'rgba(250, 204, 21, 0.24)',
      })}
    </svg>
  );
};
