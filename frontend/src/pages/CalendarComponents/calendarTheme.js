export const PRIMARY_NAVY     = '#0f172a';
export const SECONDARY_SLATE  = '#334155';
export const BRAND_PURPLE     = '#5a3d5c';
export const BRAND_PURPLE_HOV = '#4a2f4c';
export const CARD_BG          = '#ffffff';
export const CARD_SHADOW      = '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -2px rgba(0, 0, 0, 0.05)';
export const BORDER_LIGHT     = '1px solid #e2e8f0';
export const RADIUS_LG        = '14px';

export const MONTH_NAMES = [
  'Ianuarie', 'Februarie', 'Martie', 'Aprilie', 'Mai', 'Iunie',
  'Iulie', 'August', 'Septembrie', 'Octombrie', 'Noiembrie', 'Decembrie',
];

export const DAYS_OF_WEEK = ['Lun', 'Mar', 'Mie', 'Joi', 'Vin', 'Sâm', 'Dum'];

export const pad2 = (n) => String(n).padStart(2, '0');

export function formatRelativeDate(dateStr, now = new Date()) {
  if (!dateStr) return '';
  const target = new Date(`${dateStr}T12:00:00`);
  const todayNoon = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0);
  const diffDay = Math.round((target - todayNoon) / 86400000);
  if (diffDay === 0) return 'Astăzi';
  if (diffDay === 1) return 'Mâine';
  if (diffDay === -1) return 'Ieri';
  if (diffDay > 1 && diffDay < 7) return `În ${diffDay} zile`;
  return target.toLocaleDateString('ro-RO', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function getDayName(dateStr) {
  if (!dateStr) return '';
  const days = ['Duminică', 'Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă'];
  return days[new Date(`${dateStr}T12:00:00`).getDay()];
}

export const corporateInputStyle = {
  padding: '10px 14px',
  borderRadius: '8px',
  border: BORDER_LIGHT,
  backgroundColor: '#ffffff',
  color: '#0f172a',
  fontSize: '14px',
  outline: 'none',
  width: '100%',
  boxSizing: 'border-box',
  fontFamily: 'Inter, system-ui, sans-serif',
};

export const corporateLabelStyle = {
  fontSize: '12px',
  fontWeight: '700',
  color: SECONDARY_SLATE,
  display: 'block',
  marginBottom: '5px',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
};
