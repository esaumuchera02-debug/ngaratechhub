# Design Tokens

Token reference for **Ngaratechhub**. Use utility classes and CSS variables — never raw values.

## Colors

Apply with any color utility: `bg-<name>`, `text-<name>`, `border-<name>`, `ring-<name>`, `divide-<name>`, etc.

| Name | CSS variable |
|---|---|
| `background` | `--background` |
| `foreground` | `--foreground` |
| `card` | `--card` |
| `card-foreground` | `--card-foreground` |
| `popover` | `--popover` |
| `popover-foreground` | `--popover-foreground` |
| `primary` | `--primary` |
| `primary-foreground` | `--primary-foreground` |
| `secondary` | `--secondary` |
| `secondary-foreground` | `--secondary-foreground` |
| `muted` | `--muted` |
| `muted-foreground` | `--muted-foreground` |
| `accent` | `--accent` |
| `accent-foreground` | `--accent-foreground` |
| `brand` | `--brand` |
| `brand-foreground` | `--brand-foreground` |
| `whatsapp` | `--whatsapp` |
| `whatsapp-foreground` | `--whatsapp-foreground` |
| `surface` | `--surface` |
| `destructive` | `--destructive` |
| `destructive-foreground` | `--destructive-foreground` |
| `border` | `--border` |
| `input` | `--input` |
| `ring` | `--ring` |
| `sidebar` | `--sidebar` |
| `sidebar-foreground` | `--sidebar-foreground` |
| `sidebar-primary` | `--sidebar-primary` |
| `sidebar-primary-foreground` | `--sidebar-primary-foreground` |
| `sidebar-accent` | `--sidebar-accent` |
| `sidebar-accent-foreground` | `--sidebar-accent-foreground` |
| `sidebar-border` | `--sidebar-border` |
| `sidebar-ring` | `--sidebar-ring` |

## Typography

Typography classes (`font-*` for families, `text-*` for sizes):

| Class | CSS variable |
|---|---|
| `font-sans` | `--font-sans` |

## Border Radius

Border-radius classes:

| Class | CSS variable |
|---|---|
| `rounded-sm` | `--radius-sm` |
| `rounded-lg` | `--radius-lg` |
| `rounded-xl` | `--radius-xl` |
| `rounded` | `--radius` |

## Ngara Tech Hub brand mapping

The official logo and user-confirmed brand reference are the source of truth:

- Black: `#000000` — primary text, structure and high-contrast actions.
- Sky blue: `#3AB7FF` — brand accent, highlights, focus and selected states.
- White: `#FFFFFF` — backgrounds and clean surfaces.

Use semantic tokens (`primary`, `brand`, `accent`) in components. Do not introduce coral, mustard/yellow, generic navy or unrelated blue shades. Use black text on sky-blue surfaces and white text on black surfaces. Keep body text and muted UI colours accessible.
