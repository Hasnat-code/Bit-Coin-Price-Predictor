import React from 'react';

const paths = {
  forecast: 'm13 2-9 12h7l-1 8 10-12h-7l1-8Z',
  metrics: 'M4 19V5m0 14h16M8 15v-4m4 4V7m4 8v-6',
  price: 'M4 16 10 10l4 4 6-8m-5 0h5v5',
  day: 'M12 6v6l4 2m5-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  week: 'M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm-1 5h16M8 3v4m8-4v4',
  rsi: 'M3 12h4l3-6 4 12 3-6h4',
};

export default function DashboardIcon({ name }) {
  return (
    <svg className="nq-icon" width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" focusable="false">
      <path d={paths[name]} />
    </svg>
  );
}
