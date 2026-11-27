export const colors = {
  emerald: '#0A7B4F',
  green: '#059669',
  mint: '#10B981',
  gold: '#D97706',
  amber: '#F59E0B',
  coral: '#E05A47',
  alabaster: '#FAF9F6',
  white: '#FFFFFF',
  stone: '#E7E5E4',
  ink: '#111827',
  muted: '#64748B',
  overlay: 'rgba(255,255,255,0.92)',
} as const;
export const radii = { card: 24, pill: 999, control: 16 } as const;
export const shadows = {
  card: {
    shadowColor: '#111827',
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
} as const;
