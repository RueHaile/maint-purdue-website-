// Shared Tailwind class strings so the design system (buttons, inputs, cards,
// tables, modals) stays byte-for-byte consistent across every page instead of
// each file re-typing its own slightly different utility string.

export const btnBase = 'rounded-md px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed';
export const btnPrimary = `${btnBase} bg-indigo-600 text-white hover:bg-indigo-700`;
export const btnSecondary = `${btnBase} border border-gray-300 text-gray-700 bg-white hover:bg-gray-50`;
export const btnDanger = `${btnBase} bg-red-600 text-white hover:bg-red-700`;
export const btnSecondarySm = 'rounded-md px-3 py-1.5 text-xs font-medium border border-gray-300 text-gray-700 bg-white hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed';
export const btnDangerSm = 'rounded-md px-3 py-1.5 text-xs font-medium bg-red-600 text-white hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

export const input = 'block w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:bg-gray-100 disabled:text-gray-500';

export const card = 'bg-white shadow rounded-lg p-4';

export const label = 'block text-sm font-medium text-gray-700 mb-1';

export const pageShell = 'min-h-screen bg-gray-50 flex flex-col';
export const pageBody = 'flex-1 flex flex-col md:flex-row max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 gap-6';

export const thCls = 'px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider';
export const tdCls = 'px-4 py-3 text-sm text-gray-700';
export const tableWrap = 'overflow-x-auto';
export const table = 'min-w-full divide-y divide-gray-200';
export const thead = 'bg-gray-50';
export const tbodyDivide = 'divide-y divide-gray-200 bg-white';

export const modalOverlay = 'fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4';
export const modalContent = 'bg-white rounded-lg shadow-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto';

export const h1 = 'text-2xl font-semibold text-gray-900';
export const h2 = 'text-xl font-semibold text-gray-900';
export const h3 = 'text-base font-semibold text-gray-900';
export const muted = 'text-sm text-gray-500';
export const bodyText = 'text-sm text-gray-700';

// Semantic pill badges — kept distinct per status so equipment state is
// still readable at a glance, layered on top of the indigo/red-only spec.
export const badgeBase = 'inline-block rounded-full px-2 py-0.5 text-xs font-medium';
export const badgeColors = {
  green: 'bg-green-100 text-green-800',
  amber: 'bg-amber-100 text-amber-800',
  orange: 'bg-orange-100 text-orange-800',
  red: 'bg-red-100 text-red-800',
  purple: 'bg-purple-100 text-purple-800',
  gray: 'bg-gray-100 text-gray-800',
  indigo: 'bg-indigo-100 text-indigo-800',
} as const;

export type BadgeColor = keyof typeof badgeColors;

export function badge(color: BadgeColor): string {
  return `${badgeBase} ${badgeColors[color]}`;
}
