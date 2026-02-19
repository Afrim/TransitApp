/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        shuttle: {
          bg: '#0a0a0f',
          panel: '#0f1118',
          border: '#1e293b',
          text: '#f8fafc',
          muted: '#94a3b8',
          amber: '#f59e0b',
          cyan: '#22d3ee',
          purple: '#a78bfa',
          green: '#22c55e',
          blue: '#3b82f6',
        },
      },
      fontFamily: {
        display: ['system-ui', '-apple-system', 'sans-serif'],
      },
      keyframes: {
        pulse_ring: {
          '0%, 100%': { transform: 'scale(1)', opacity: '1' },
          '50%': { transform: 'scale(1.4)', opacity: '0.4' },
        },
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.4' },
        },
      },
      animation: {
        pulse_ring: 'pulse_ring 1.5s ease-in-out infinite',
        blink: 'blink 1s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
