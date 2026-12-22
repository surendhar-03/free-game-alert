/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './hooks/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        epic: { bg: '#E6F1FB', text: '#0C447C', badge: '#185FA5' },
        steam: { bg: '#EAF3DE', text: '#27500A', badge: '#3B6D11' },
        gog: { bg: '#FAEEDA', text: '#633806', badge: '#854F0B' },
        prime: { bg: '#FAECE7', text: '#712B13', badge: '#993C1D' },
      },
    },
  },
  plugins: [],
}
