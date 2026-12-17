// Tailwind Play CDN 設定（需在 cdn.tailwindcss.com 之後載入）
tailwind.config = {
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Noto Sans TC"', 'sans-serif'],
      },
      colors: {
        alishan: {
          forest: '#1E3A2F',
          pine: '#2D5A47',
          mist: '#F4F7F5',
          cedar: '#8B5A2B',
          sunrise: '#E07A5F',
          gold: '#F2CC8F',
          cream: '#FAF8F5',
        },
      },
    },
  },
};
