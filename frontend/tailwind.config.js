/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        jet: '#30343f',
        ghost: '#fafaff',
        periwinkle: '#e4d9ff',
        twilight: '#273469',
        space: '#1e2749',
      },
    },
  },
  plugins: [],
};
