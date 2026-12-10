---
name: splitbr
description: The docs site as a metro map. The payment is a line that splits in three at the Liquidação interchange.
colors:
  paper: "oklch(97.6% 0.004 240)"
  paper-2: "oklch(95% 0.006 240)"
  paper-3: "oklch(91.5% 0.009 240)"
  ink: "oklch(24% 0.022 255)"
  ink-2: "oklch(38% 0.02 255)"
  muted: "oklch(47% 0.02 255)"
  rule: "oklch(86% 0.011 240)"
  estacao: "oklch(99.4% 0.002 240)"
  linha-pagamento: "oklch(38% 0.018 255)"
  linha-cbs: "oklch(81% 0.115 86)"
  linha-ibs: "oklch(56% 0.105 252)"
  linha-voce: "oklch(57% 0.105 155)"
  linha-cbs-texto: "oklch(42% 0.08 80)"
  linha-ibs-texto: "oklch(45% 0.11 252)"
  linha-voce-texto: "oklch(43% 0.09 155)"
  error: "oklch(50% 0.17 27)"
  link: "oklch(45% 0.12 252)"
  focus: "oklch(48% 0.14 252)"
  escuro-paper: "oklch(20.5% 0.02 255)"
  escuro-paper-2: "oklch(23.5% 0.022 255)"
  escuro-paper-3: "oklch(28% 0.024 255)"
  escuro-ink: "oklch(94.5% 0.008 240)"
  escuro-ink-2: "oklch(83% 0.012 240)"
  escuro-muted: "oklch(72% 0.016 245)"
  escuro-rule: "oklch(34% 0.02 255)"
  escuro-pagamento: "oklch(80% 0.012 245)"
  escuro-cbs: "oklch(83% 0.11 86)"
  escuro-ibs: "oklch(72% 0.1 252)"
  escuro-voce: "oklch(74% 0.11 155)"
  escuro-link: "oklch(80% 0.08 252)"
  escuro-error: "oklch(76% 0.12 27)"
typography:
  display:
    fontFamily: "Overpass Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.3rem, 9cqw, 3.4rem)"
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Overpass Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.9rem, 3.4vw, 2.6rem)"
    fontWeight: 800
    lineHeight: 1.08
    letterSpacing: "-0.02em"
  doc-display:
    fontFamily: "Overpass Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.2rem, 4.5vw, 3rem)"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.015em"
  doc-headline:
    fontFamily: "Overpass Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Overpass Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 800
    letterSpacing: "-0.015em"
  lead:
    fontFamily: "Overpass Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.05rem, 2.6cqw, 1.2rem)"
    fontWeight: 400
    lineHeight: 1.6
  body:
    fontFamily: "Overpass Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  body-docs:
    fontFamily: "Overpass Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.7
  figure:
    fontFamily: "Overpass Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.2rem"
    fontWeight: 800
    lineHeight: 1
    fontFeature: "tnum"
  figure-large:
    fontFamily: "Overpass Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.7rem"
    fontWeight: 800
    lineHeight: 1
    fontFeature: "tnum"
  field:
    fontFamily: "Overpass Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.35rem"
    fontWeight: 800
    lineHeight: 1
    fontFeature: "tnum"
  button:
    fontFamily: "Overpass Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.95rem"
    fontWeight: 700
    lineHeight: 1
  label:
    fontFamily: "Overpass Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.88rem"
    fontWeight: 700
  map-station:
    fontFamily: "Overpass Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1
  map-value:
    fontFamily: "Overpass Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 800
    lineHeight: 1
    fontFeature: "tnum"
  code:
    fontFamily: "Overpass Mono Variable, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.9em"
rounded:
  block: "4px"
  cartucho: "8px"
  palco: "12px"
  bilhete: "16px"
  pill: "999px"
  station: "50%"
spacing:
  xs: "4px"
  sm: "8px"
  sm-plus: "12px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "48px"
  3xl: "64px"
  margem: "clamp(16px, 4vw, 48px)"
  respiro: "clamp(72px, 9vw, 120px)"
  vao: "32px"
  vao-largo: "64px"
  parada: "24px"
  parada-larga: "28px"
  largura: "1200px"
components:
  button-copiar:
    backgroundColor: "{colors.linha-pagamento}"
    textColor: "{colors.estacao}"
    typography: "{typography.button}"
    padding: "0 20px"
  button-copiar-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.estacao}"
  button-copiar-copiado:
    backgroundColor: "{colors.linha-voce-texto}"
    textColor: "{colors.estacao}"
  comando:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.code}"
    rounded: "{rounded.pill}"
    padding: "0 16px 0 20px"
    height: "52px"
  button-mapa:
    backgroundColor: "{colors.estacao}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "44px"
  button-mapa-hover:
    backgroundColor: "{colors.paper-3}"
    textColor: "{colors.ink}"
  button-mapa-discreto:
    backgroundColor: "{colors.estacao}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.pill}"
    height: "44px"
  button-brand:
    backgroundColor: "{colors.linha-pagamento}"
    textColor: "{colors.estacao}"
  button-brand-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.estacao}"
  link-linha:
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    height: "44px"
  campo:
    backgroundColor: "{colors.estacao}"
    textColor: "{colors.ink}"
    typography: "{typography.field}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "56px"
  cartucho:
    backgroundColor: "{colors.estacao}"
    textColor: "{colors.ink}"
    rounded: "{rounded.cartucho}"
    padding: "2cqw 2.4cqw"
  bilhete:
    backgroundColor: "{colors.estacao}"
    textColor: "{colors.ink}"
    rounded: "{rounded.bilhete}"
    padding: "24px 28px"
  estacao-marker:
    backgroundColor: "{colors.estacao}"
    rounded: "{rounded.station}"
    size: "{spacing.parada}"
  code-chip:
    backgroundColor: "{colors.paper-3}"
    textColor: "{colors.ink}"
    rounded: "{rounded.cartucho}"
    padding: "4px 12px"
  code-fecho:
    backgroundColor: "{colors.linha-pagamento}"
    textColor: "{colors.estacao}"
    typography: "{typography.code}"
    rounded: "{rounded.cartucho}"
    padding: "0 20px"
    height: "52px"
  demo-button-primary:
    backgroundColor: "{colors.linha-pagamento}"
    textColor: "{colors.estacao}"
    rounded: "{rounded.pill}"
    padding: "12px 20px"
    height: "48px"
  demo-button-primary-hover:
    backgroundColor: "{colors.ink}"
  demo-palco:
    backgroundColor: "{colors.paper-2}"
    textColor: "{colors.ink}"
    rounded: "{rounded.palco}"
    padding: "24px"
---

# Design System: splitbr

The site's user-facing copy is Brazilian Portuguese (pt-BR). Token names, CSS classes and code comments are in Portuguese too, so this file keeps those names (`estacao` is "station", `linha` is "line", `voce` is "you", `escuro` is "dark"). The prose here is in English, like the rest of the repo's docs.

Sources: `docs/site/.vitepress/theme/custom.css` (tokens, light and dark modes, docs pages, view transitions), `inicio.css` (landing page), `MapaLinha.vue` and `mapa.ts` (hero map, geometry, train timeline), `DemoSplit.vue` and `demo.css` (interactive demo), `Layout.vue` and `movimento.ts` (transitions and counting).

## Overview

**Creative North Star: "Linha, the payment as a metro line"**

The site is a metro map. It draws on the São Paulo metro diagram and on the game Mini Metro: thick lines that run only at 0, 45 and 90 degrees, white stations with a dark outline, and an interchange drawn as a capsule. A payment travels down a graphite trunk, splits in three at the Liquidação interchange, and arrives at three terminals: CBS to the Union on the yellow line, IBS to states and municipalities on the blue line, and what is left for you on the green line. The green line then keeps going and becomes the spine of the landing page. Each section heading is a station on it.

The ground is cool, light map paper with a faint blue cast. Dark mode is the same map at night: blue-graphite paper, light ink, and stations that invert to a dark fill with a light outline. The Brazilian palette is present but muted, never flag-saturated. The world is flat. Depth comes from 2px ink outlines and from the station white sitting one step above the paper, not from shadows.

Motion is the trip itself. A train carries R$ 1.000,00 down the trunk, the terminals count their values as it arrives, and stations flash when the reader reaches them. Every page is born in its final state in the HTML. Motion only runs in the browser with JavaScript and without `prefers-reduced-motion`.

**Key Characteristics:**
- Four line colours with fixed meaning: graphite payment, yellow CBS, blue IBS, green "you".
- Octilinear geometry (0, 45, 90 degrees), checked by tests in `mapa.test.ts`.
- Stations: white circle, dark outline. Interchange: capsule. Terminals: pills outlined in their line's colour.
- One typeface family: Overpass for everything, Overpass Mono only for code. Weights 400, 700 and 800.
- Flat surfaces, 2px ink outlines, pill-shaped controls.
- Light by default, with a full night mode.

## Colors

A cool, low-chroma paper and graphite base carrying four muted line colours, each with one meaning.

### Primary
- **Payment Graphite** (`linha-pagamento`): the trunk line, the payment itself. Also every primary action fill: the Copy button, the VitePress brand button, the demo's primary button, the closing command chip. Hover darkens to Graphite Ink.
- **Muted Flag Green** (`linha-voce`): what is left for you after the split. It is the page spine on the landing page, the underline of the main text link, the arrival ring on new versions and the filled track in the demo's step rail.

### Secondary
- **Muted Union Yellow** (`linha-cbs`): the CBS branch to the Union. Also the momentary flash a station takes when the train passes or the section arrives, the text selection tint (50% mix), the warning custom block tint, and the focus colour in dark mode.
- **Muted State Blue** (`linha-ibs`): the IBS branch to states and municipalities.

### Text twins
- **Ochre Label** (`linha-cbs-texto`), **Blue Label** (`linha-ibs-texto`), **Green Label** (`linha-voce-texto`): darker versions of the line colours for when a line becomes text on paper. Green Label also fills the Copy button in its "copied" state and colours a count while it runs. In dark mode the twins collapse back to the night line colours.

### Tertiary
- **Link Blue** (`link`): body links, the VitePress brand accent, the caret colour.
- **Focus Blue** (`focus`): the 2px focus outline in light mode.
- **Signal Red** (`error`): invalid field border and error text.

### Neutral
- **Cool Map Paper** (`paper`): page ground, nav background.
- **Sidebar Paper** (`paper-2`): sidebar, code blocks, info blocks, the demo stage.
- **Shaded Paper** (`paper-3`): table headers, inline code, row hover (60% mix), map button hover.
- **Graphite Ink** (`ink`): headings, figures, every 2px outline and station stroke.
- **Soft Graphite** (`ink-2`): body text in landing sections, secondary labels, station names on the map.
- **Signage Grey** (`muted`): captions, table heads, the scrollbar thumb, the "from" stop in version rows.
- **Map Rule** (`rule`): 1px table dividers, doc h2 top rule, unlit stations, the dimmed track during the train trip (80% mixed into paper).
- **Station White** (`estacao`): station fill, the cartouche, the receipt, the field, terminal pills. One step above paper.

### Night mode
The `.dark` block remaps every role to the `escuro-*` values. Paper becomes Night Paper (`escuro-paper`), ink becomes a light grey-blue (`escuro-ink`), and Station White becomes Night Paper, so stations read as dark discs with a light outline. Line colours lift in lightness (`escuro-pagamento`, `escuro-cbs`, `escuro-ibs`, `escuro-voce`). Focus turns to the night yellow (`escuro-cbs`). Text on graphite fills (Copy, brand button) switches to Night Paper.

### Named Rules
**The Four Lines Rule.** The four line colours carry money, not decoration. Graphite is the payment, yellow is CBS to the Union, blue is IBS to states and municipalities, green is what is left for you. A new chart, legend or map uses the same mapping.

**The Text Twin Rule.** Line colours draw lines, fills and dots. When a line colour has to be text on paper, use its `-texto` twin. Union Yellow is never text on paper.

**The Muted Brazil Rule.** The yellow, blue and green stay at the chroma in the tokens (0.105 to 0.115). No saturated flag colours.

## Typography

**Display Font:** Overpass Variable (with ui-sans-serif, system-ui, sans-serif)
**Body Font:** Overpass Variable (same stack)
**Label/Mono Font:** Overpass Mono Variable (with ui-monospace, SFMono-Regular, Menlo, monospace), for code only

**Character:** Overpass descends from Highway Gothic, the lettering of road signs, so headings read like signage on a transit map. Both families are self-hosted through `@fontsource-variable`, with no call to Google Fonts.

### Hierarchy
- **Display** (800, `clamp(2.3rem, 9cqw, 3.4rem)`, 1.02, -0.03em): the landing h1 inside the map's cartouche. From 1024px it sizes to the map container at 3.6cqw.
- **Headline** (800, `clamp(1.9rem, 3.4vw, 2.6rem)`, 1.08, -0.02em): landing section headings, each one a station on the spine.
- **Doc Display** (800, `clamp(2.2rem, 4.5vw, 3rem)`, 1.05, -0.015em): h1 on documentation pages.
- **Doc Headline** (800, 1.75rem, 1.15): h2 on documentation pages, with a 1px rule above and 32px of padding.
- **Title** (800, 1.25rem): doc h3. The demo's step title uses 800 1.5rem/1.15.
- **Lead** (400, `clamp(1.05rem, 2.6cqw, 1.2rem)`): the line under the hero title, Soft Graphite, max 40ch.
- **Body** (400, 1rem, 1.6 on the landing page, 1.7 in docs): landing paragraphs cap at 46ch to 52ch.
- **Figure** (800, 1.2rem, line-height 1, tabular): money in the receipt. The net amount row goes to 1.7rem, the field input to 1.35rem, demo headline figures to `clamp(1.6rem, 3vw, 2.4rem)`.
- **Button** (700, 0.92rem to 0.95rem, line-height 1): Copy, map buttons, demo tabs.
- **Label** (700, 0.88rem): table heads, legends, field labels. Captions and the visit counter use the same size at 400.
- **Map labels** (station names 700 15px, terminal values 800 18px and 22px for "you", destination names 800 15px; 13px on the compact map).
- **Code** (Overpass Mono, 0.9em).

### Named Rules
**The Three Weights Rule.** The site uses 400, 700 and 800, nothing else.

**The Sign Voice Rule.** Headings are sentence case, 800, with tight negative tracking and `text-wrap: balance`. No uppercase headings.

**The Tabular Money Rule.** Money, versions and dates are always set in tabular numerals.

**The Mono Is Code Rule.** Overpass Mono appears only in code: the npx command, inline code, code blocks.

## Layout

The landing page is a single column inside a 1200px wrapper with side margins of `clamp(16px, 4vw, 48px)`. Sections breathe with `clamp(72px, 9vw, 120px)` of vertical padding. The wrapper is a size container, and map-related measures use container units.

The page spine: a green bar (`linha-voce`) runs down the whole page at a fixed axis. On narrow screens the axis sits at `min(7cqw, 39.2px)` and the bar is `min(2.5cqw, 14px)` wide. From 1024px the axis is 4cqw and the bar 1cqw. These match the green line's x in the hero map (28 of 400 on the compact map, 48 of 1200 on the wide one), so the map's green line continues as the spine without a break. Section content is indented by the axis plus a 32px gap (64px from 1024px). Each section heading carries a 24px station (28px from 1024px) on the axis. The last section ends the line in a terminal: the station becomes a capsule 1.8 times as wide.

The hero map has two drawings. The compact one (viewBox 400x420, max 560px wide) stacks below the title, with the controls under it. The wide one (viewBox 1200x600) takes the full width from 1024px, and the title cartouche sits on it at x 260, y 16, 580 wide and 344 tall. `mapa.test.ts` checks that no line crosses that region, the terminal pills or their names.

Breakpoints: 720px (version table rows collapse into a grid), 640px (the role branches stack their command and link), 960px (the receipt section and the closing text go to two columns, 5fr and 6fr), 1024px (wide map, cartouche over the map). Spacing steps in use: 4, 8, 12, 16, 24, 32, 40, 48 and 64px.

### Named Rules
**The Octilinear Rule.** Every line on a map runs at 0, 45 or 90 degrees. The tests enforce it.

**The Clear Cartouche Rule.** Lines route around text. No line crosses the title cartouche, a terminal pill or a terminal name.

## Elevation & Depth

The system is flat. There are no elevation shadows anywhere: the demo sets `--demo-shadow` and `--demo-shadow-card` to `none`. Depth comes from outline and tone. Objects that sit on the map (the cartouche, the receipt, the field, the command pill, map buttons) are Station White with a 2px Graphite Ink border, one tonal step above the paper. `box-shadow` appears only as a hard ring, never as a blur.

### Shadow Vocabulary
- **Station ring** (`box-shadow: 0 0 0 2px var(--color-ink)`): the 14px colour dots in the receipt and legends, which also carry a 3px Station White border so the dot looks like a station.
- **New-version ring** (`box-shadow: 0 0 0 3px var(--color-estacao), 0 0 0 6px var(--linha-voce)`): marks a stop whose version changed since the previous check.

### Named Rules
**The Flat Map Rule.** Nothing floats. A surface earns presence with a 2px ink outline and Station White, never with a blur shadow.

## Shapes

The form language is the transit diagram. Lines have round caps and joins. Stations are circles: on the map, radius 0.8 times the line width with a 4.5 stroke (3.5 on the compact map); in HTML, a 24px disc whose border is 20% of its diameter. The interchange is a capsule (40 by 52 with `rx` of half the width on the wide map). Terminals and the origin are pills outlined in their line colour (3px, 4px for "you"). Trains are capsules in their line colour with a Station White stroke, each carrying its amount on an ink tag (beside it on vertical lines, above it on lines that run right).

Interactive controls are pills (999px): the command, map buttons, the field, demo tabs and segments, the demo step track. Containers have modest corners: 8px for the cartouche, the inline code chip, the closing command chip and the chart frame; 12px for demo panels; 16px for the receipt and the demo shell. Doc custom blocks and the demo coach tip use 4px. The colour bar in the receipt is made of pill segments, 12px tall with 4px gaps.

## Components

### Buttons
Character: graphite capsules that look like train cars, with a quick press.
- **Shape:** pill (999px).
- **Primary (Copy, brand, demo primary):** Payment Graphite fill, Station White text, 700. The Copy button lives inside the command pill and fills its full 52px height with 20px side padding. Demo primary is 48px tall with 12px 20px padding.
- **Hover / Focus:** fill shifts to Graphite Ink in 120ms ease-out. Press scales to 0.97. The Copy button's focus outline sits inside it (offset -4px, Station White). Its "copied" state fills with Green Label and resets after 2.4s.
- **Map button (secondary):** Station White fill, 2px ink border, ink text, 44px tall, 0 20px padding, 700 0.92rem. Hover fills with Shaded Paper. The quiet variant ("Pausar os trens") uses a Map Rule border and Soft Graphite text. It is a toggle with a fixed label: when pressed (`aria-pressed="true"`) it fills with ink and Station White text, and pausing mid-trip ends the trip at its final values.
- **Demo ghost:** transparent, Link Blue text, 1px rule border. Disabled at 40% opacity.

### Command
The npx command is the main action. A pill with a 2px ink border on paper, min 52px tall, holding the command in Overpass Mono 0.98rem (padding 0 16px 0 20px) and the Copy button flush right. At the end of the page the same command appears as a graphite chip with an 8px radius and Station White text.

### Line link
The main text link ("Rode em 10 minutos"): ink text at 700, min 44px tall, with a 3px green underline offset 0.3em. Hover turns the underline to ink. Body links elsewhere are Link Blue with a 1px underline at 0.18em to 0.2em that thickens to 2px on hover.

### Inputs / Fields
- **Style:** pill, 56px tall, max 320px wide, Station White, 2px ink border, 0 20px padding. The "R$" prefix is Signage Grey and the value is 800 1.35rem tabular.
- **Focus:** a 2px Focus outline at 2px offset on the whole pill (`:focus-within`). Hover softens the border to Soft Graphite.
- **Error:** border turns Signal Red and a 0.92rem red message appears below, in a reserved 1.4em slot.
- **Demo fields:** a 12px-radius box with a 2px rule border, range inputs tinted Payment Graphite.

### Cards / Containers
- **Cartouche:** the map legend box that holds the h1, the lead and the command. Station White, 2px ink border, 8px radius, padding 2cqw 2.4cqw. Only drawn as a box from 1024px. Below that the title sits on the paper.
- **Receipt (bilhete):** Station White, 2px ink border, 16px radius, 24px 28px padding. A table of rows split by 1px rules: label 400 Soft Graphite, value as Figure. Each row starts with a 14px station dot in its line colour. A pill colour bar shows the split.
- **Demo shell and stage:** paper shell with a 1px rule border and 16px radius. The stage is Sidebar Paper with a 12px radius and 24px padding.
- **Shadow Strategy:** none, see Elevation & Depth.

### Navigation
The VitePress navbar and sidebar, themed. Nav background is paper, the sidebar is Sidebar Paper. The site title is Overpass 800 1.2rem with -0.01em tracking. Menu links are 700. Footer links are Link Blue and underlined. Switching between light and dark opens the new theme as a circle growing from the toggle button.

### Hero map (signature)
An SVG metro map drawn from `mapa.ts`. The graphite trunk descends through the stations "Nota emitida" and "Pagamento" to the Liquidação interchange, then splits: yellow to the Union terminal, blue to states and municipalities, green straight down to "Você recebe", where it becomes the page spine. Line width is 12 on the wide map and 10 on the compact one. Station names sit to the right of the trunk. Every value comes from `calcularSplit`, the published segregation formula.

On load the tracks dim to Map Rule and fill with colour behind a train. Each station the train passes pulses (scale 1.35, flash of Union Yellow). At the interchange the train splits into three, and each terminal pill counts its value from zero as its train arrives, with a 900ms tint of its line colour. After the trip, small cars circulate on every line (SMIL), pausable with a button and paused automatically when the map is off screen. "Passar outro boleto" reruns the trip with another sample value and a visit counter. A visually hidden live region states the split in words.

### Station heading
Each landing h2 is a station on the green spine: a 24px disc (28px from 1024px) with a Station White fill and an ink border at 20% of its size, centred on the axis at the heading's first line. Before the section arrives the border is Map Rule. When it arrives (the heading crosses 65% of the viewport) the station lights: a 480ms pulse to scale 1.3 with a Union Yellow fill, plus a green ring that expands to 2.6 times and fades over 900ms. A small green "you" train with an ink outline rides the spine, sticky at 55% of the viewport height.

The roles section ("Escolha a sua posição") is a set of branches: each role is a label over a green line that leaves the spine, passes through a command box (radius 8, ink outline) or a quiet "Nada para instalar" box, and ends at a pill link outlined in ink, the terminal. The chart section sits on a full-bleed Paper 2 band for rhythm.

### Version line
The official versions table draws each row as a line segment: the previous version is a muted stop, a 6px graphite line runs across the cell border, and the current version is an ink stop with its name in 800 1.15rem below. A changed version gets the New-version ring. On entry the segments draw left to right in a cascade.

### Contract chart
An SVG chart where each series is a line 8 units thick with round caps: the official contract in graphite, the packages in green. Stops are Station White circles with a 4-unit stroke. Grid lines are dashed (2 6) in Map Rule. The delay marker is a dashed (4 4) Soft Graphite line with an 800 label.

### Motion grammar
Motion lives with the components above. This part collects the shared grammar so new work stays consistent.

- **Curves:** `--ease-out` (`cubic-bezier(0.16, 1, 0.3, 1)`) for arrivals and settling. `--ease-trem` (`cubic-bezier(0.65, 0, 0.35, 1)`) for anything that travels along a line. The train in the hero speeds up and brakes with a cubic in-out, and branch trains brake with a cubic out.
- **Durations:** `--dur-micro` 120ms for hover and press, `--dur-short` 220ms for state changes. The hero trip: trunk 1500ms, a 280ms stop at the interchange, branches 900ms (green) and 1500ms (yellow and blue), counts 420ms.
- **Counting:** numbers count up and decelerate (cubic out) instead of appearing. In the receipt, CBS counts first and IBS follows 160ms later.
- **Page change:** only the content moves. The old page fades out in 140ms ease-in and the new one enters from 12px below in 320ms. Nav and sidebar stay still.
- **Demo steps:** a step enters from the side it moved toward (16px, 220ms) and leaves in 110ms. The step train moves in 560ms on `--ease-trem`.

**The Born Final Rule.** Every page renders its final values in the HTML. Motion only runs with JavaScript and without `prefers-reduced-motion`, and under reduced motion the map shows full lines, correct values and no trains.

**The Line Easing Rule.** Movement along a line uses `--ease-trem`. Arrivals use `--ease-out`.

## Do's and Don'ts

### Do:
- **Do** keep the line colours on their meanings: `linha-pagamento` for the payment, `linha-cbs` for CBS and the Union, `linha-ibs` for IBS and states and municipalities, `linha-voce` for what is left for you.
- **Do** use the `-texto` twins whenever a line colour becomes text on paper.
- **Do** draw map lines only at 0, 45 and 90 degrees, with round caps and joins, and route them around text.
- **Do** draw stations as Station White circles with an ink outline, and interchanges as capsules.
- **Do** give surfaces that sit on the map Station White and a 2px ink border instead of a shadow.
- **Do** make interactive controls pills (999px) at least 44px tall.
- **Do** set money, versions and dates in tabular numerals.
- **Do** keep headings in Overpass 800, sentence case, with negative tracking.
- **Do** ship the final state in the HTML and make every animation optional under `prefers-reduced-motion`.
- **Do** define every new colour for both modes, light in `:root` and night in `.dark`.

### Don't:
- **Don't** draw lines at any angle other than 0, 45 or 90 degrees.
- **Don't** set Union Yellow (`linha-cbs`) as text on paper.
- **Don't** saturate the Brazilian colours beyond the token values.
- **Don't** add blur shadows or floating cards.
- **Don't** use Overpass Mono outside code, or weights other than 400, 700 and 800.
- **Don't** set headings in uppercase.
- **Don't** copy São Paulo metro logos or marks, or banknote imagery.
- **Don't** load fonts from Google; the families are self-hosted.
- **Don't** hide a value behind an animation: a count always ends on the exact value from `calcularSplit`.
