/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        app: {
          bg: '#030712',
          card: '#111827',
          border: '#1f2937',
          muted: '#9ca3af',
          primary: '#4f46e5',
          suspicion: '#f97316',
        },
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(99, 102, 241, 0.2), 0 12px 40px rgba(15, 23, 42, 0.45)',
      },
      backgroundImage: {
        'hero-grid':
          'radial-gradient(circle at top, rgba(79, 70, 229, 0.24), transparent 35%), radial-gradient(circle at bottom right, rgba(34, 197, 94, 0.16), transparent 30%)',
      },
    },
  },
  plugins: [],
};
