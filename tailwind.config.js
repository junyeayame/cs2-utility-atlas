/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#070a0f',
          900: '#0c1118',
          850: '#111824',
          800: '#16202f',
          700: '#1f2d40',
        },
        tactical: {
          gold: '#f5a623',
          amber: '#fbbf24',
          ct: '#38bdf8',
          smoke: '#cbd5e1',
          flash: '#facc15',
          molly: '#f97316',
          he: '#4ade80',
        },
      },
      fontFamily: {
        sans: [
          '"Inter"',
          '"PingFang SC"',
          '"Microsoft YaHei"',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
        mono: ['"JetBrains Mono"', '"Consolas"', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 24px rgba(245, 166, 35, 0.25)',
        pin: '0 6px 18px rgba(0, 0, 0, 0.55)',
      },
    },
  },
  plugins: [],
};
