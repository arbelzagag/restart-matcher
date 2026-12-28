import animate from "tailwindcss-animate";

/** @type {import('tailwindcss').Config} */
export default {
    darkMode: ["class"],
    content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
  	extend: {
  		opacity: Object.fromEntries(Array.from({ length: 101 }, (_, i) => [i, `${i / 100}`])),
  		borderRadius: {
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 4px)',
  			sm: 'calc(var(--radius) - 8px)'
  		},
  		colors: {
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))',
  				hover: 'hsl(var(--primary-hover))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))'
  			},
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			logo: 'hsl(var(--logo))',
  			hero: { sky: 'hsl(var(--hero-sky))', honey: 'hsl(var(--hero-honey))', mint: 'hsl(var(--hero-mint))', on: 'hsl(var(--hero-on))', alert: 'hsl(var(--hero-alert))', 'alert-on': 'hsl(var(--hero-alert-on))' },
  			'brand-navy': {
  				DEFAULT: 'hsl(var(--brand-navy) / <alpha-value>)',
  				foreground: 'hsl(var(--brand-navy-foreground) / <alpha-value>)'
  			},
  			'brand-cyan': 'hsl(var(--brand-cyan))',
  			signal: {
  				urgent: 'hsl(var(--signal-urgent) / <alpha-value>)',
  				risk: 'hsl(var(--signal-risk) / <alpha-value>)',
  				wait: 'hsl(var(--signal-wait) / <alpha-value>)',
  				'wait-soft': 'hsl(var(--signal-wait-soft) / <alpha-value>)',
  				ok: 'hsl(var(--signal-ok) / <alpha-value>)',
  				'ok-soft': 'hsl(var(--signal-ok-soft) / <alpha-value>)',
  				alt: 'hsl(var(--signal-alt) / <alpha-value>)',
  				'alt-soft': 'hsl(var(--signal-alt-soft) / <alpha-value>)',
  				sent: 'hsl(var(--signal-sent) / <alpha-value>)',
  				declined: 'hsl(var(--signal-declined) / <alpha-value>)',
  				pending: 'hsl(var(--signal-pending) / <alpha-value>)'
  			},
  			board: {
  				sales: 'hsl(var(--board-sales) / <alpha-value>)',
  				'sales-soft': 'hsl(var(--board-sales-soft) / <alpha-value>)',
  				'sales-lane': 'hsl(var(--board-sales-lane) / <alpha-value>)',
  				match: 'hsl(var(--board-match) / <alpha-value>)',
  				today: 'hsl(var(--board-today) / <alpha-value>)',
  				'match-fill': 'hsl(var(--board-match-fill) / <alpha-value>)',
  				'match-soft': 'hsl(var(--board-match-soft) / <alpha-value>)',
  				'match-lane': 'hsl(var(--board-match-lane) / <alpha-value>)',
  				ops: 'hsl(var(--board-ops) / <alpha-value>)',
  				'ops-soft': 'hsl(var(--board-ops-soft) / <alpha-value>)',
  				'ops-lane': 'hsl(var(--board-ops-lane) / <alpha-value>)',
  				ink: 'hsl(var(--board-ink) / <alpha-value>)',
  				muted: 'hsl(var(--board-muted) / <alpha-value>)',
  				line: 'hsl(var(--board-line) / <alpha-value>)',
  				page: 'hsl(var(--board-page) / <alpha-value>)',
  				pref: 'hsl(var(--board-pref) / <alpha-value>)',
  				'pref-soft': 'hsl(var(--board-pref-soft) / <alpha-value>)'
  			},
  			warm: {
  				DEFAULT: 'hsl(var(--warm))',
  				soft: 'hsl(var(--warm-soft))',
  				foreground: 'hsl(var(--warm-foreground))'
  			},
  			chart: {
  				'1': 'hsl(var(--chart-1))',
  				'2': 'hsl(var(--chart-2))',
  				'3': 'hsl(var(--chart-3))',
  				'4': 'hsl(var(--chart-4))',
  				'5': 'hsl(var(--chart-5))'
  			},
  			sidebar: {
  				DEFAULT: 'hsl(var(--sidebar-background))',
  				foreground: 'hsl(var(--sidebar-foreground))',
  				primary: 'hsl(var(--sidebar-primary))',
  				'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
  				accent: 'hsl(var(--sidebar-accent))',
  				'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
  				border: 'hsl(var(--sidebar-border))',
  				ring: 'hsl(var(--sidebar-ring))'
  			}
  		},
  		fontFamily: {
  			heading: ['var(--font-heading)'],
  			body: ['var(--font-body)'],
  			display: ['var(--font-display)'],
  			mono: ['var(--font-mono)']
  		},
  		keyframes: {
  			'accordion-down': {
  				from: { height: '0' },
  				to: { height: 'var(--radix-accordion-content-height)' }
  			},
  			'accordion-up': {
  				from: { height: 'var(--radix-accordion-content-height)' },
  				to: { height: '0' }
  			}
  		},
  		animation: {
  			'accordion-down': 'accordion-down 0.2s ease-out',
  			'accordion-up': 'accordion-up 0.2s ease-out'
  		}
  	}
  },
  plugins: [animate],
}
