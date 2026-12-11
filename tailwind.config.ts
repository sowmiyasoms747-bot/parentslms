import type { Config } from 'tailwindcss';

/** Design tokens shared with the Super Admin and Content Creator portals. */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#103B73', deep: '#0A2A6B', start: '#103B93' },
        primary: { DEFAULT: '#1650D8', hover: '#1243B8' },
        ink: '#0D1B3E',
        muted: '#53627F',
        bg: '#F4F7FB',
        line: '#E1E7F2',
        surface: '#FFFFFF',
        success: { DEFAULT: '#0F7B4F', bg: '#E5F6EE' },
        warning: { DEFAULT: '#8A5300', bg: '#FFF3DC' },
        error: { DEFAULT: '#C0262D', bg: '#FDECEC' },
        info: { DEFAULT: '#1650D8', bg: '#E9F0FF' },
        neutral: { DEFAULT: '#4A5874', bg: '#EEF1F6' },
        account: { DEFAULT: '#5B3DB8', bg: '#EFEAFB' },
        accent: '#F39C12',
        parent: '#DB2777',
      },
      fontFamily: {
        heading: ['Lexend', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        title: ['27px', { lineHeight: '34px', fontWeight: '700' }],
        card: ['17px', { lineHeight: '24px', fontWeight: '600' }],
        body: ['14px', { lineHeight: '21px' }],
        th: ['11.5px', { lineHeight: '16px', letterSpacing: '0.04em' }],
      },
      borderRadius: { control: '10px', card: '14px' },
      width: { sidebar: '248px', 'sidebar-collapsed': '68px' },
      height: { topbar: '64px' },
      maxWidth: { content: '1240px' },
      boxShadow: { card: '0 1px 2px rgba(13,27,62,0.04), 0 1px 3px rgba(13,27,62,0.06)', pop: '0 12px 32px rgba(13,27,62,0.18)' },
      transitionDuration: { 150: '150ms', 200: '200ms', 250: '250ms', 600: '600ms' },
      screens: { coarse: { raw: '(pointer: coarse)' }, desk: '1200px' },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'modal-in': {
          from: { opacity: '0', transform: 'translate(-50%, -48%) scale(0.98)' },
          to: { opacity: '1', transform: 'translate(-50%, -50%) scale(1)' },
        },
        'pop-in': { from: { opacity: '0', transform: 'translateY(-4px)' }, to: { opacity: '1', transform: 'none' } },
        'drawer-in': { from: { transform: 'translateX(-100%)' }, to: { transform: 'none' } },
        shimmer: { '0%': { backgroundPosition: '-400px 0' }, '100%': { backgroundPosition: '400px 0' } },
      },
      animation: {
        'fade-in': 'fade-in 200ms ease-out',
        'modal-in': 'modal-in 200ms ease-out',
        'pop-in': 'pop-in 150ms ease-out',
        shimmer: 'shimmer 1.4s linear infinite',
        'drawer-in': 'drawer-in 250ms ease-in-out',
      },
    },
  },
  plugins: [],
} satisfies Config;
