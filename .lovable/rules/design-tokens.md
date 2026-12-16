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

- Deep Navy: `#2C3E50` — primary structure, primary actions and high-contrast text.
- Coral: `#FF6F61` — brand accent, emphasis and selected states; use the `brand` token rather than hardcoding the value.
- Soft Yellow: `#F9E79F` — restrained highlight surfaces.
- Off White: `#FAFAFA` — light page and surface backgrounds.

Use semantic tokens (`primary`, `brand`, `accent`) in components. Do not introduce unrelated cyan/blue brand accents or raw colour values in new UI. Preserve accessible contrast: coral surfaces use the accessible dark-ink foreground token, and navy surfaces use white text.
