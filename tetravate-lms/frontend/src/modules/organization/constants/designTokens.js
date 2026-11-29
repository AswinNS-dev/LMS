/**
 * TETRAVATE LMS - Organization Admin Design Tokens
 * Source of truth: Approved Enterprise Multi-Tenant Design System
 */

export const COLOR_TOKENS = {
  // Brand & Accent
  adminNavy: '#1E3A8A',
  primary: '#2563EB',
  primaryHover: '#1D4ED8',
  primarySoft: '#EFF6FF',
  primaryBorder: '#BFDBFE',

  // Neutrals - Daylight
  bgCanvas: '#F4F6F9',
  bgSurface: '#FFFFFF',
  bgSubtle: '#F8FAFC',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',

  // Typography
  textPrimary: '#0F172A',
  textBody: '#334155',
  textMuted: '#64748B',

  // Semantics
  success: '#16A34A',
  successSoft: '#DCFCE7',
  successBorder: '#BBF7D0',

  warning: '#D97706',
  warningSoft: '#FEF3C7',
  warningBorder: '#FDE68A',

  error: '#DC2626',
  errorSoft: '#FEE2E2',
  errorBorder: '#FECACA',

  info: '#0284C7',
  infoSoft: '#E0F2FE',
  infoBorder: '#BAE6FD',
};

export const DARK_COLOR_TOKENS = {
  adminNavy: '#1E40AF',
  primary: '#3B82F6',
  primaryHover: '#60A5FA',
  primarySoft: 'rgba(59, 130, 246, 0.16)',
  primaryBorder: 'rgba(59, 130, 246, 0.35)',

  bgCanvas: '#0B1120',
  bgSurface: '#111827',
  bgSubtle: '#1E293B',
  border: '#1E293B',
  borderStrong: '#334155',

  textPrimary: '#F1F5F9',
  textBody: '#CBD5E1',
  textMuted: '#94A3B8',

  success: '#22C55E',
  successSoft: 'rgba(34, 197, 94, 0.16)',
  successBorder: 'rgba(34, 197, 94, 0.32)',

  warning: '#F59E0B',
  warningSoft: 'rgba(245, 158, 11, 0.16)',
  warningBorder: 'rgba(245, 158, 11, 0.32)',

  error: '#EF4444',
  errorSoft: 'rgba(239, 68, 68, 0.16)',
  errorBorder: 'rgba(239, 68, 68, 0.32)',

  info: '#38BDF8',
  infoSoft: 'rgba(56, 189, 248, 0.16)',
  infoBorder: 'rgba(56, 189, 248, 0.32)',
};

export const PALETTE_TOKENS = [
  { name: 'Prussian Navy (Admin)', hex: '#1E3A8A', role: 'Admin badge & sidebar brand header' },
  { name: 'Royal Cobalt Blue', hex: '#2563EB', role: 'Primary CTAs & active nav indicator' },
  { name: 'Deep Cobalt Hover', hex: '#1D4ED8', role: 'Button hover states' },
  { name: 'Ice Cobalt Tint', hex: '#EFF6FF', role: 'Active sidebar pill & subtle tints' },
  { name: 'Cool Alabaster Slate', hex: '#F4F6F9', role: 'Main workspace background canvas' },
  { name: 'Pure White Surface', hex: '#FFFFFF', role: 'Cards, tables, sidebar, modals' },
  { name: 'Midnight Navy Ink', hex: '#0F172A', role: 'Primary headings & KPI metrics' },
  { name: 'Charcoal Slate Ink', hex: '#334155', role: 'Table rows & body copy' },
  { name: 'Sage Emerald', hex: '#16A34A', role: 'Active status, passed & completion bars' },
  { name: 'Warm Amber', hex: '#D97706', role: 'Pending approvals, drafts & renewals' },
  { name: 'Crimson Alert', hex: '#DC2626', role: 'Inactive learners, failed & delete alerts' },
  { name: 'Crisp Cerulean', hex: '#0284C7', role: 'Instructor role badges & system info' }
];

export const TENANT_BRAND_PRESETS = [
  {
    id: 'apex',
    name: 'Apex Tech Academy',
    shortCode: 'AT',
    primaryColor: '#2563EB',
    domain: 'apextech.tetravate.io',
    tagline: 'Enterprise Cloud & AI Institute'
  },
  {
    id: 'horizon',
    name: 'Horizon Business School',
    shortCode: 'HB',
    primaryColor: '#1E3A8A',
    domain: 'horizon.tetravate.io',
    tagline: 'Executive Leadership & Strategy'
  },
  {
    id: 'medcore',
    name: 'MedCore Clinical Institute',
    shortCode: 'MC',
    primaryColor: '#0284C7',
    domain: 'medcore.tetravate.io',
    tagline: 'Healthcare & Clinical Sciences'
  }
];
