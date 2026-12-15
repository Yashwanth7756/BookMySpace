# BookMySpace Design System

## 1. Theme & Surface Rules
- **Theme:** Light theme (`paper` `#FFFFFF` background).
- **Flat backgrounds:** Backgrounds are flat colours, never gradients.
- **Allowed text gradient:** Hero heading text only (`#000000` left to `#666666` right).
- **Dark surfaces:** Only `#000000`, `#181818`, `#1F1F1F`, `#272727`, `#313131`, `#131209`.
- **Borders:** Always 1px `edge` (`#E4E4E7`) on all four sides or none (never single-sided card borders).

## 2. Colour Tokens (`tailwind.config.ts`)
| Token | Value | Use |
|---|---|---|
| `paper` | `#FFFFFF` | Page background |
| `surface` | `#F5F5F5` | Cards, sections |
| `ink` | `#0A0A0A` | Main text |
| `muted` | `#52525B` | Secondary text |
| `edge` | `#E4E4E7` | Borders (all four sides) |
| `brand` | `#2563EB` | Primary button, links, focus ring |
| `dark` | `#181818` | Ticker, footer, dark panels |
| `dark-raised` | `#1F1F1F` | Cards on dark |
| `line1` | `#E4572E` | Main Auditorium |
| `line2` | `#17A2A2` | Seminar Hall 1 |
| `line3` | `#F2B134` | Seminar Hall 2 |
| `line4` | `#6C4AB6` | Conference Hall |

### Status Colours (always paired with text label)
- **Available:** text `#15803D` on `#DCFCE7`
- **Pending:** text `#B45309` on `#FEF3C7`
- **Confirmed:** text `#1D4ED8` on `#DBEAFE`
- **Rejected:** text `#B91C1C` on `#FEE2E2`
- **Cancelled:** text `#52525B` on `#F4F4F5`

## 3. Typography
- **Primary font:** `Manrope` (weights `400`, `500`, `600`) via `@fontsource-variable/manrope`.
- **Monospace font:** `Geist Mono` (`@fontsource/geist-mono`) only for times, `"IST"`, data labels, ticker, and proof line.
- **Rules:** No Inter, Roboto, Arial, Open Sans, or Helvetica. No italics. No weight above `600`. No hyphens inside visible sentences. Sentence case for headings and buttons. Headings use `text-wrap: balance`; body copy uses `text-wrap: pretty`.

### Named Text Styles (26 classes)
- `heading-1` (`text-6xl`, 600) to `heading-6` (`text-xl`, 600)
- `title-1` (`text-xl`, 500) to `title-5` (`text-xs`, 500)
- `body-1`..`body-3` (`text-base`, 600/500/400), `body-4`..`body-6` (`text-sm`, 600/500/400)
- `button-lg` (`text-lg`, 600), `button-md` (`text-base`, 600), `button-sm` (`text-sm`, 600), `button-xsm` (`text-xs`, 600)
- `caption-1`..`caption-2` (`text-sm`, 500/400), `caption-3`..`caption-5` (`text-xs`, 600/500/400)

## 4. Spacing Scale (`extend.spacing`)
`0`: `0px`, `25`: `2px`, `50`: `4px`, `75`: `8px`, `100`: `12px`, `200`: `16px`, `300`: `24px`, `400`: `32px`, `500`: `40px`, `600`: `48px`, `700`: `64px`, `800`: `80px`, `900`: `96px`.
Main buttons use `py-75 px-100` (`8px` vertical, `12px` horizontal).

## 5. Corner Radius
Tailwind radius values only. Nested shapes with gap `< 32px` follow: `inner radius = outer radius - gap` (when `> 2px`).

## 6. Icons & Motion
- **Icons:** `@phosphor-icons/react` (`regular` or `bold` only). No emojis, no Material icons.
- **Motion:** Base curve `cubic-bezier(0.22, 1, 0.36, 1)`. Layout/position `500ms`; colour/opacity hover `300ms` (never `< 200ms`). Animate only `transform` and `opacity` (`transition-[transform,opacity]`). Pressed state `scale(0.98)`. Scroll reveals rise `32px` and fade `0 -> 1` over `700ms` once via `IntersectionObserver`. `prefers-reduced-motion` reduces movement to opacity-only.
