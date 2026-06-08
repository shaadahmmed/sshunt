import type { TailwindConfig } from 'react-email';
import plugin from 'tailwindcss/plugin';

export const colors = {
	// Page / card backgrounds
	bg: '#ffffff',
	'bg-2': '#f0f5f5', // email page bg — light teal wash (matches frontend muted)
	'bg-accent': '#d1fae5', // emerald-100
	'bg-amber': '#fef3c7', // amber-100
	'bg-danger': '#fee2e2', // red-100

	// Foreground / text
	fg: '#0f1c1c', // oklch(0.14 0.025 175) — near-black, teal cast
	'fg-2': '#3d5050', // secondary text
	'fg-3': '#6b7c7c', // muted — oklch(0.50 0.012 175)

	// Primary — emerald
	primary: '#059669', // emerald-600
	'primary-light': '#34d399', // emerald-400
	'primary-dark': '#047857', // emerald-700

	// Accent — amber
	secondary: '#fbbf24', // amber-400
	'secondary-light': '#fef3c7', // amber-100

	// Utilities
	border: '#e2e8e8', // oklch(0.912 0.005 175)
	danger: '#dc2626', // red-600
	'danger-light': '#fee2e2', // red-100
} as const;

const fontScale = {
	11: { fontSize: '11px', fontWeight: '420', letterSpacing: '-0.033px', lineHeight: '1.5' },
	13: { fontSize: '13px', fontWeight: '420', letterSpacing: '-0.039px', lineHeight: '1.5' },
	14: { fontSize: '14px', fontWeight: '450', lineHeight: '1.5' },
	16: { fontSize: '16px', fontWeight: '420', letterSpacing: '-0.048px', lineHeight: '1.5' },
	24: { fontSize: '24px', fontWeight: '600', letterSpacing: '-0.084px', lineHeight: '1' },
	28: { fontSize: '28px', fontWeight: '600', letterSpacing: '-0.084px', lineHeight: '1.3' },
	32: { fontSize: '32px', fontWeight: '600', letterSpacing: '-0.64px', lineHeight: '1.25' },
	40: { fontSize: '40px', fontWeight: '600', letterSpacing: '-0.8px', lineHeight: '1.1' },
} as const;

export const tailwindConfig: TailwindConfig = {
	plugins: [
		plugin(({ addUtilities, addVariant }) => {
			addVariant('mobile', '@media (max-width: 600px)');
			const utilities: Record<string, Record<string, string>> = {};
			for (const [step, token] of Object.entries(fontScale)) {
				utilities[`.font-${step}`] = token as Record<string, string>;
			}
			addUtilities(utilities);
		}),
	],
	theme: {
		extend: {
			colors,
			fontFamily: {
				sans: ['Inter', 'system-ui', 'sans-serif'],
			},
		},
	},
};
