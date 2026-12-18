# Style guide

Visual and interaction specs for the public directory and every public MVP surface (FR-1.2 to FR-1.13, FR-2, FR-3). The admin dashboard is specified in the Admin part at the end. Theme tokens live in `src/index.css`. Dark mode is the default, light mode is complete. Use semantic tokens only, never hex values in components. Tone is institutional-friendly: plain pt-BR, no emoji, restrained red.

## Tokens

Existing shadcn tokens are used as defined in `src/index.css`. Additions:

| Token            | Dark      | Light     | Use                                           |
| ---------------- | --------- | --------- | --------------------------------------------- |
| `status-success` | `#4ade80` | `#166534` | Active badge text, icon, border and tint      |
| `status-warning` | `#fbbf24` | `#92400e` | Full badge and notice                         |
| `status-danger`  | `#ff6467` | `#c10007` | Link broken badge, inline error, error notice |
| `border-strong`  | `#6b6b78` | `#85858f` | Borders of interactive controls               |

Tailwind names: `text-status-success`, `border-border-strong`, and so on. Badge and notice fills are the status color at 14% over `card` (`bg-status-success/14` over a `bg-card` parent; notices use 10%). Badge borders use the status color at 35%.

`accent` and `accent-foreground` are the brand-tinted emphasis pair, not a generic hover surface. They mark things that carry meaning: the New chip, the Nosso badge and icon, and the Accent button variant ("Limpar filtros"). Neutral interaction (hover, pressed, icon buttons, menus) uses `muted` and `secondary`. Never override a component's color per call site: if a control needs a different color, it needs its own variant.

`border` and `input` stay for decorative dividers only (about 1.3:1, exempt from contrast rules because they carry no information). Anything a user must perceive as a control boundary uses `border-border-strong`: search, filter pills, outline and secondary buttons, the Channel chip.

## Measured contrast

Text needs 4.5:1, control boundaries and icons 3:1.

| Pair                                                                     | Dark  | Light |
| ------------------------------------------------------------------------ | ----- | ----- |
| Active text on its tint                                                  | 7.62  | 5.73  |
| Full text on its tint                                                    | 7.90  | 5.69  |
| Link broken text on its tint                                             | 5.06  | 4.92  |
| `accent-foreground` on `accent` (New chip, Nosso badge)                  | 7.64  | 6.97  |
| Primary button text on `primary`                                         | 5.88  | 5.88  |
| `muted-foreground` on `card`                                             | 7.52  | 6.70  |
| `muted-foreground` on `background`                                       | 8.13  | 6.42  |
| `border-strong` on `card`                                                | 3.37  | 3.65  |
| `border-strong` on `background`                                          | 3.65  | 3.50  |
| `ring` on `background`                                                   | 6.13  | 5.64  |
| `foreground` on danger notice (10% over `card`)                          | 14.30 | 14.85 |
| `status-danger` icon on danger notice                                    | 5.40  | 5.33  |
| `status-danger` field error text on `card`                               | 6.13  | 6.42  |
| `foreground` on warning notice (10% over `card`)                         | 13.30 | 15.32 |
| `status-warning` icon on warning notice                                  | 8.68  | 6.07  |
| `primary-foreground` on `primary` (pill, selected segment, checked box)  | 5.88  | 5.88  |
| `primary` wordmark "M" on `background` (20px, 650, large text, 3:1)    | 3.25  | 5.64  |
| `foreground` on `muted` (member message box)                             | 14.37 | 15.72 |
| `muted-foreground` on `muted` (option descriptions on hover)             | 6.65  | 5.89  |
| `accent-foreground` on `accent` (Admin card icon)                        | 7.64  | 6.97  |
| `accent-foreground` on `card` (new category row)                         | 7.72  | 7.95  |
| `foreground` on `accent` (selected reason card)                          | 16.11 | 15.69 |
| `ring` on `card` (Admin card border: `ring` in dark, `primary` in light) | 5.67  | 5.88  |

## Copy rules

- The product name is "UFMGrupos": "UFMG" in capitals and "rupos" in lowercase, sharing the G (only the M is pronounced, as in UFMG). In all-caps contexts write "UFMGRUPOS". The name is used in full everywhere, with no short form.
- The university is always named. Short text (subtitle, footer, labels) uses "UFMG". Long text (About, disclaimer) uses "Universidade Federal de Minas Gerais (UFMG)" at its first mention.
- "a universidade" is allowed only after the university has been named earlier in the same piece of text (one modal body, one paragraph block). A line that stands alone, such as the header subtitle or the footer line, never uses it.
- Applies to every user-facing string, including error messages, notices and tooltips.

## Type and spacing

| Role                              | Size / line height | Weight          |
| --------------------------------- | ------------------ | --------------- |
| Wordmark                          | 20/28              | 650             |
| Detail title                      | 18/26              | 650             |
| Category name                     | 15/22              | 600             |
| Card title                        | 15/20              | 550             |
| Body, buttons, pills              | 14/20              | 400, 500 or 600 |
| Card description, header subtitle | 13/18              | 400             |
| Chip, badge, caption              | 12/16              | 500             |
| Search input                      | 16                 | 400             |

The search input is 16px to prevent iOS zoom. Description text is limited to 65 characters per line (`max-w-prose`). Spacing is multiples of 4px: 4 between card lines, 6 between chips, 8 between controls, 12 between categories, 16 side margin at 360 to 430px, 24 from 768px. Desktop is a single 960px container, two category columns from 768px.

## Page header

- Row 1 is a flex row, `gap-2`, `min-h-11`, inside a container-query wrapper (`@container`) with `px-4`. Order: wordmark (`mr-auto`, `whitespace-nowrap`, `text-xl font-semibold`, "M" in `text-primary`, "UF" and "Grupos" in the foreground color), Suggest pill, theme toggle, About.
- Suggest pill: Primary variant, `rounded-full h-11 pl-3 pr-3.5 gap-1.5`, `Plus` 16px, label "Sugerir grupo", always visible, `aria-label` "Sugerir grupo". Measured with Geist Variable: wordmark 97.1px, pill 141.4px with the full label and 98.5px with "Sugerir", two 44px icon buttons, three 8px gaps. Full label: 350.5px, which does not fit the 328px content width at 360px. Short label: 307.6px, 20.4px to spare. So the label shortens when the row content is under 351px (`@max-[350px]`): at 360px (328px content) and 375px (343px) it reads "Sugerir"; from 390px (358px) it reads "Sugerir grupo". The label shortens, the 44px targets and the 16px margin never do. Opens the Suggest modal (FR-1.13). Hover, pressed and focus follow the Primary button.
- Theme toggle: Ghost icon button 44x44, 20px icon. `Sun` while dark, `Moon` while light. `aria-label` states the action: "Mudar para o tema claro" while dark, "Mudar para o tema escuro" while light.
- About: Ghost icon button 44x44, `Info` 20px, `aria-label` "Sobre e regras".
- Row 2: mission subtitle, `text-[13px] leading-[18px] text-muted-foreground`, `line-clamp-2`, `max-w-[60ch]`.
- Sample subtitle: "Diretório feito por estudantes para encontrar grupos e canais de WhatsApp da UFMG."

## Sticky search and filter region

- `sticky top-0 z-10 bg-background px-4 pt-2 pb-1`, solid, no blur.
- Bottom border `border-b border-transparent`, switched to `border-border` once the page has scrolled (about 60px).
- Contains the search input and the filter pill bar.

## Search input

- `InputGroup`: height 44, `rounded-lg`, `border border-border-strong bg-card`, `Search` 18px `text-muted-foreground` at the start.
- Focus: `border-ring` plus `ring-[3px] ring-ring/35`.
- With text: a 36px clear button, `X` 16px, `aria-label` "Limpar busca", `hover:bg-muted`.
- Disabled during the first load: `opacity-50`.
- Placeholder: "Buscar grupos e canais".

## Filter pills

- Visual height 36 inside a 44px tap area (wrapper `min-h-11`, pill `h-9`). `rounded-full border border-border-strong bg-card px-3.5 text-sm font-medium`.
- Hover `bg-muted`, pressed `bg-secondary scale-[.97]`.
- Selected: `bg-primary border-primary text-primary-foreground` plus a `Check` 14px before the label. The check keeps selection from relying on color.
- Focus-visible: 2px `ring` outline, 2px offset, on the pill.
- Disabled: `opacity-45`. `Full` is hidden (not just disabled) while Channels is selected.
- Order, with a 1px `bg-border` separator between groups: kind (Grupos, Canais), availability (Somente ativos, Lotado, Link quebrado), administration (Nossos, De terceiros).
- The bar scrolls horizontally with the scrollbar hidden and snaps (`snap-x snap-mandatory`, each pill `snap-start`) so it always rests on a pill boundary. The bar bleeds to the screen edges (`-mx-4 px-4`, `md:-mx-6 md:px-6`, matching `scroll-px`) while its first pill stays on the page margin, so the screen clips the next pill and that clipped pill is the main cue that more exists. The side with hidden content also gets a 20px edge fade (mask), and a side with nothing hidden gets none. For mouse users a 32px round chevron button (`ChevronLeft` / `ChevronRight` 20px, `bg-card`, `border-border-strong`) appears over that edge only while the bar is hovered or a pill has keyboard focus, and scrolls by 200px. Touch screens get no buttons, so nothing covers the clipped pill. The buttons are absent for a side with nothing hidden. The buttons are `aria-hidden` and out of the tab order because every pill is keyboard reachable. Smooth scrolling is off under `prefers-reduced-motion`.
- Reset: appears at the end of the bar whenever a pill or query is active. Accent variant, `RotateCcw` 16px, text "Limpar filtros", 44px high.

## Expand and collapse all

- Ghost button, 44px high, `font-medium text-sm`, icon plus label. State drives the label: "Expandir tudo" with `ChevronsUpDown`, "Recolher tudo" with `ChevronsDownUp`, 18px.
- Left of it, a `text-[13px] text-muted-foreground` `aria-live="polite"` result count ("3 resultados").

## Category accordion

- Container: `rounded-lg border border-border bg-card overflow-hidden`.
- Header: min height 52, `px-4`, name `text-[15px] font-semibold` truncated, count badge, `ChevronDown` 18px `text-muted-foreground`, rotated 180deg when open (200ms).
- Count badge: `h-5 min-w-6 rounded-full bg-secondary px-[7px] text-xs font-medium tabular-nums text-muted-foreground`.
- Hover `bg-muted`.
- Focus-visible: ring on the container, not the header: `has-[:focus-visible]:outline-2 outline-offset-2 outline-ring` on the container, `outline-none` on the header. The container clips its children, so an inner ring would be cut at the corners.
- Content area: `border-t border-border p-1`.
- Two columns from 768px, `gap-3`, `items-start`.

## Group card

Row inside the accordion content: `relative w-full rounded-lg px-3 py-2.5 min-h-16 text-left`, a button.

- Line 1: title, then the Nosso icon if applicable, then the status badge at the end (`flex items-start gap-2`).
- Title: `text-[15px] leading-5 font-medium`, wraps onto as many lines as needed (`break-words`, `text-pretty`). The status badge and icon stay aligned to the first line.
- Nosso icon: `BadgeCheck` 16px, `mt-0.5`, `text-primary` in light and `text-accent-foreground` in dark (3.01:1 for `primary` on the dark card is too thin), plus an `sr-only` "Nosso". De terceiros shows nothing on the card.
- Line 2: optional chips (Canal, then Novo), then the description in `text-[13px] leading-[18px] text-muted-foreground truncate` (one line).
- States: hover `bg-muted`; pressed `bg-secondary`; focus-visible `outline-2 -outline-offset-2 outline-ring` (the row is rounded and inset 4px, so the ring is a full rounded outline).
- Dividers between rows: a 1px `bg-border` line inset 12px on each side, hidden next to a hovered or focused row.
- Skeleton variant: two `Skeleton` bars (16px at about 50% width, 12px at about 85%) per row, `px-4 py-3`, same container.

## Badges and chips

Common: `inline-flex h-[22px] items-center gap-1 rounded-full border px-2 text-xs font-medium whitespace-nowrap`, icon 12px. None relies on color alone.

| Element                    | Look                                                             | Icon            |
| -------------------------- | ---------------------------------------------------------------- | --------------- |
| Active                     | status-success text, 14% tint, 35% border                        | `CircleCheck`   |
| Full (groups only)         | status-warning, same recipe                                      | `CircleAlert`   |
| Link broken                | status-danger, same recipe, dashed border                        | `Link2Off`      |
| New                        | `bg-accent text-accent-foreground`, 40% accent-foreground border | none, text only |
| Channel                    | transparent, `text-foreground border-border-strong`              | `Megaphone`     |
| Nosso (detail only)        | `h-6 text-[13px]`, like New                                      | `BadgeCheck`    |
| De terceiros (detail only) | `h-6 text-[13px]`, like Channel, no icon                         | none            |

New shows only for `status = 'active'` listings (FR-1.8). Full never appears for channels.

## Group detail (Drawer below 640px, Dialog from 640px)

- Surface: `bg-card border-border`. Drawer: top corners 18, grab handle 40x4 `bg-border-strong`, `max-h-[88%]` scrolls. Dialog: `rounded-2xl p-5`, `w-[min(480px,calc(100%-32px))]`.
- Header: title `text-lg font-semibold` (wraps), badge row beneath (administration badge, Channel, New, status), 44x44 close button with `X` 20px and `aria-label` "Fechar".
- Description: 14/21, `max-w-prose`.
- Meta rows (`dl`, two columns): `Folder` 14px "Categoria", `Calendar` 14px "Atualizado em" with the `updated_at` date from `Intl.DateTimeFormat('pt-BR')`. Labels `text-muted-foreground`.
- Actions: full-width stacked buttons, `gap-2`.
  - Active: primary "Entrar no grupo" ("Seguir canal" for channels), then outline "Informar um problema" with `Flag` 16px.
  - Full: disabled primary, warning notice "Este grupo atingiu o limite de participantes do WhatsApp. Se houver vaga, avise a gente.", secondary "Avisar que não está mais lotado", then the outline report button.
  - Link broken: disabled primary, danger notice "O link de convite deste grupo não funciona mais. Se você tem o link novo, envie para a gente.", primary "Enviar novo link" with `Plus`, then the outline report button.
  - "Avisar que não está mais lotado" and "Enviar novo link" open the Report modal already on that reason (see Report flow). Status and ownership badges are followed by an info trigger (see Explanations and legend).
- Motion: drawer rises 250ms `cubic-bezier(.2,.8,.2,1)`; dialog fades 200ms with a 4% vertical offset; scrim `bg-black/60` fades 200ms. Escape and scrim click close, focus returns to the card that opened it.

## Buttons

Minimum height 44, `rounded-lg px-4.5 text-sm font-semibold`, icon 16px with `gap-2`.

| Variant   | Look                                                                                                                 |
| --------- | -------------------------------------------------------------------------------------------------------------------- |
| Primary   | `bg-primary text-primary-foreground`; hover darkens 12%; pressed darkens 22% and `scale-[.98]`                       |
| Secondary | `bg-secondary border-border-strong`                                                                                  |
| Outline   | transparent, `border-border-strong`, hover `bg-muted`                                                                |
| Ghost     | transparent, `text-foreground`, hover `bg-muted`, pressed `bg-secondary` (icon buttons: Info, close)                 |
| Accent    | transparent, `text-accent-foreground`, hover `bg-accent` (reset filters only)                                        |
| Disabled  | `opacity-50 cursor-not-allowed`, no hover or press                                                                   |
| Loading   | disabled, `aria-busy`, `LoaderCircle` 16px spinning, label "Abrindo…" (join) or "Enviando…" (forms), width unchanged |
| Pill      | Primary with `rounded-full h-11 pl-3 pr-3.5 gap-1.5`, only the header Suggest button                                 |

Every enabled interactive control (buttons, links, tabs, switches, checkboxes, select triggers, accordion triggers) shows `cursor: pointer`, set once in the base layer of `index.css`. Disabled controls show `cursor-not-allowed`.

Focus-visible on every variant: 2px `ring` outline, 2px offset. There is no destructive button in the POC.

## Feedback surfaces

- Join failure: a danger notice directly above the primary button, `mb-2` (8px gap), `role="alert"`, `rounded-lg border border-status-danger/40 bg-status-danger/10 p-3 text-[13px] text-foreground`, `TriangleAlert` 16px in `status-danger`. No button inside it. After a failure the primary button reads "Tentar de novo" with `RotateCcw` (there is no second retry button) and returns to "Entrar no grupo" or "Seguir canal" on the next attempt. During the retry the notice stays (so the button does not move under the finger) and the button shows its Loading state ("Abrindo…"). The notice changes only when the result arrives. Messages per reason: generic "Não foi possível abrir o convite. Tente de novo."; Turnstile "Não conseguimos confirmar que você é uma pessoa. Recarregue a página e tente de novo."; rate limit "Muitas tentativas seguidas. Tente de novo mais tarde."; network "Sem conexão. Verifique a internet e tente de novo."; not available "Este grupo não está mais disponível. Atualize a lista para ver o estado atual." (no retry: the primary stays disabled with its normal label).
- Form-level error (submit fails): the same danger notice at the top of the form, `role="alert"`, with the specific message for the code. Field errors: `text-[13px] leading-[18px] text-status-danger`, `TriangleAlert` 16px, directly under the field, linked with `aria-describedby`, and the field gets `aria-invalid` and `border-status-danger`. Errors show on blur after the first touch and update while typing; on submit all fields validate, focus moves to the first invalid field, and a summary notice "Corrija os campos destacados e envie de novo." appears at the top of the form in an `aria-live` region.
- Neutral form note: neutral notice (`bg-muted`, `role="note"`) for the admin notice, the false-report line and the pinned group chip.
- Notices (full, link broken, stale): `rounded-lg border p-3 text-[13px]`, icon 16px, `role="note"` or `role="status"`. Stale uses the neutral variant (`bg-muted border-border`, `Info` in `text-muted-foreground`): "Os dados podem estar desatualizados. Não foi possível atualizar a lista agora."
- Full-page error: dashed `border-border-strong` panel, `WifiOff`-style 28px icon (`Wifi` in the sample), title "Não foi possível carregar a lista", body "Verifique sua conexão e tente de novo.", primary "Tentar de novo". `role="alert"`.
- Empty search: same panel, `Search` 28px, title "Nenhum grupo encontrado", body "Tente outros termos ou limpe os filtros. Conhece um grupo que falta aqui?", secondary "Sugerir um grupo" with `Plus` (secondary because the header pill is the primary Suggest action, FR-1.7), next to the Accent "Limpar filtros" when a filter is active.
- Skeleton: `Skeleton` with a 1.4s shimmer, search disabled, `aria-busy` on the list.

## Footer

Static, at the end of the page, `border-t border-border px-4 pt-5 pb-7`. Links "Sobre e regras", "Sugerir um grupo", "Pedir atualização ou remoção" (stacked below 640px, one row with `gap-6` from 640px): 44px high, `text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground`. Below, `text-xs` line: "Projeto independente de estudantes, sem vínculo com a UFMG."

## Modal container (Suggest, Report, About)

Same surface as the group detail: Drawer below 640px (top corners 18, grab handle, `max-h-[88%]` scrolls), centered Dialog from 640px (`rounded-2xl p-5`, `w-[min(480px,calc(100%-32px))]`). The header row is sticky (`bg-card`): optional Back (Ghost icon 44x44, `ArrowLeft` 20px, `aria-label` "Voltar"), title (`text-lg font-semibold`), Close (Ghost icon 44x44, `X` 20px). An optional one-line description sits under it (`text-[13px] leading-[18px] text-muted-foreground`). Body gap is 16px between blocks and 6px inside a field (label, control, hint, error). Every step has Back; the thank-you state has only Close. Focus is trapped, Escape and scrim close, focus returns to the opener.

## Suggest modal

**Step 1, choose** ("Sugerir um grupo", description "Quem é você neste pedido?"). Three stacked option cards, `gap-2`, each a button: `min-h-[72px] w-full rounded-lg border border-border-strong bg-card p-3 gap-3`, 40px round icon holder at the start, title `text-[15px] font-semibold`, description `text-[13px] text-muted-foreground`, `ChevronRight` 20px at the end. Hover `bg-muted`, pressed `bg-secondary scale-[.99]`, focus-visible ring. Admin card ("Sou admin de um grupo ou canal", description "Envie o seu grupo ou canal para a lista.", `ShieldCheck`): leading, `border-primary` (`border-ring` in dark), icon holder `bg-accent text-accent-foreground`. Member card ("Sou membro do grupo", description "A gente te ajuda a avisar o admin.", `Users`): neutral, icon holder `bg-muted`. Idea card ("Tenho uma ideia de grupo", `Lightbulb`): last, dashed border, title `font-medium`. The rules callout follows the cards.

**Rules callout** (choose, admin form and idea steps; not the member step or the thank-you): `rounded-lg border border-border bg-muted p-3 text-[13px] leading-[18px]`, rows with `Check` 16px in `text-muted-foreground`: "Só grupos e canais de WhatsApp." / "Veja a lista antes de enviar. Só envie um segundo grupo igual se o listado estiver lotado." The choose step adds a middle row, "Participa ou administra um grupo ou canal? Escolha acima como quer ajudar." The admin-only rule is not a callout row: the flow carries it (cards, banner, member step, declaration).

**Admin form** (title "Sou admin"). Order: neutral notice ("Para manter a lista confiável, o envio é feito por quem administra. Não é o admin? Volte e escolha “Sou membro”."), rules callout, Group/Channel toggle, name, category, invite, description, phone with consent, admin declaration, false-report line, submit.

- Group/Channel toggle: a `radiogroup` of two 44px segments in one track (`rounded-lg border border-border-strong bg-card p-[3px] gap-[3px]`). Selected segment: `bg-primary text-primary-foreground font-semibold` plus `Check` 14px. Hover `bg-muted`. Built on `RadioGroup` with native radio inputs. Legend "Tipo", options "Grupo" and "Canal". Pasting a link of the other kind switches the toggle (TR-1.13).
- Text input: `min-h-11 rounded-lg border border-border-strong bg-card px-3 text-base`; hover `bg-muted`; focus `border-ring ring-[3px] ring-ring/35`; error `border-status-danger`; disabled `opacity-50`. Textarea: same, `min-h-24 py-2.5`.
- Counter: in the label row, right-aligned, `text-xs tabular-nums text-muted-foreground` ("12/100"); over the limit it becomes `text-status-danger font-semibold`. Shown on name (100) and description (300) fields.
- Category combobox (creatable): trigger looks like an input (`min-h-11`, placeholder "Escolher ou criar categoria" in `text-muted-foreground`, `ChevronDown` 18px). Popover (`bg-popover border-border-strong rounded-lg`) holds a search row and options of 44px; the selected option shows `Check`; when the text matches nothing a last row `Plus` + `Criar categoria "<texto>"` in `text-accent-foreground font-medium`.
- Invite field: label "Link ou código de convite", hint "Cole o link completo ou só o código.", error "Esse não é um convite de grupo do WhatsApp." (channel: "de canal").
- Admin declaration and contact consent are `Checkbox` rows (see Checkbox). Declaration text: "Declaro que sou administrador deste grupo, que concordo que ele seja listado no UFMGrupos e que ele segue as regras da comunidade (sem spam, ódio, conteúdo adulto ou violência)." Channel: "deste canal". Error "Marque a declaração para enviar." under it, box border `status-danger`.
- Submit: Primary, full width, `Plus` + "Enviar para análise". While in flight: disabled, `aria-busy`, `LoaderCircle` spinning, "Enviando…", all fields disabled, typed data kept. After a server error the button is enabled again and the specific error notice shows at the top (ALREADY_LISTED "Este grupo já está na lista. Procure pelo nome antes de enviar.").
- Above the submit: `text-[13px] text-muted-foreground` "Denúncias e envios falsos ou automáticos são ignorados e limitados."

**Checkbox row**: `min-h-11 gap-3 py-2.5`, the 44px hit area is the input itself (`size-11`, transparent, offset `-left-3`) over a visible 20px box. Box: `rounded-[5px] border-[1.5px] border-border-strong bg-card`; hover `bg-muted`; checked `bg-primary border-primary` with `Check` 14px `text-primary-foreground`; focus-visible 2px `ring` outline with 2px offset on the box; error `border-status-danger`; disabled `opacity-50`. Long labels wrap at `text-sm leading-5`; the box stays aligned to the first line.

**Phone input** (TR-1.12, FR-2.3): a single control, `rounded-lg border border-border-strong bg-card`, containing a country button (`BR` code chip, dial code, `ChevronDown`, 44px high, right divider `border-border-strong`, `aria-label` "País: Brasil +55") and a `type="tel"` input (`text-base`, no border). Brazil +55 preselected, auto-formatted as typed. Focus-within shows the input focus ring on the whole control. Invalid: `border-status-danger` plus the field error "Digite um número de WhatsApp completo e válido." Disabled: `opacity-50`. The country list is the combobox popover (search row, 44px options with the dial code right-aligned).

- Under the control: `text-[13px] text-muted-foreground`, `Lock` 12px, "Só visível para admins do UFMGrupos." and an underlined "Privacidade" link that opens About & Rules at the Privacy block.
- Consent (TR-1.15): a Checkbox row below the note, rendered only while the number is non-empty, label "Concordo em ser contatado(a) pela equipe do UFMGrupos neste número sobre este pedido." It expands in 150ms (`grid-rows-[0fr]` to `grid-rows-[1fr]`, none under reduced motion) and pushes the content below down. Its wrapper is `aria-live="polite"`, so the label is announced when it appears. Clearing the number removes it and unchecks it. Required while visible.

**Member step** (title "Avise o admin", description "Quem lista o grupo ou canal é o admin. Já deixamos a mensagem pronta para você enviar."; no rules callout). Label "Mensagem para o admin", then a read-only box: `rounded-lg border border-border bg-muted p-3 text-sm leading-[21px]`, `tabindex="0"`, `select-all`, `max-w-prose`. It is plain text, no bubble, no tail, no WhatsApp green, so it never reads as a sent message. Message: "Oi! Sabia que dá para listar o nosso grupo no UFMGrupos, o diretório de grupos e canais de WhatsApp da UFMG feito por estudantes? Só o admin consegue enviar. Acesse {{url}}, toque em Sugerir um grupo e escolha Sou admin. É grátis e leva um minuto." Below, two full-width buttons stacked, `gap-2`: Primary "Compartilhar no WhatsApp" (`Send`), Outline "Copiar mensagem" (`Copy`). From 640px the box and buttons keep the 480px dialog width. Footnote `text-[13px] text-muted-foreground`: "Nada é enviado ao UFMGrupos neste passo. Você escolhe quem recebe a mensagem." Copy confirms with the toast "Mensagem copiada."; when the clipboard API is missing the text is selected and the toast reads "Texto selecionado. Copie manualmente."

**Idea step** (title "Tenho uma ideia", description "Sugira um grupo que ainda não existe. Só grupos, canais não entram como ideia."). Rules callout, name (100), category combobox, "Para que serve o grupo" textarea (20 to 300, counter), phone labeled "Seu WhatsApp (opcional)" with consent while typed, hint "Sem número a ideia é aceita, mas a equipe não consegue avisar você.", false-report line, Primary "Enviar ideia" with `Plus`.

**Thank-you** (replaces the body, TR-1.11): title "Recebemos o seu pedido", a 48px round holder (`bg-status-success/14 text-status-success`, `CircleCheck` 28px), text "Uma pessoa da equipe vai analisar. Nada muda sozinho na lista. Obrigado por ajudar.", Primary "Fechar". Form state is cleared.

## Report flow

Title "Informar um problema", description with the group name. When opened from the detail, a neutral notice pins the target: status badge plus the group name in bold.

- Reason picker: a `radiogroup` of option cards with `min-h-14`, title `text-sm font-semibold`, description `text-[13px] text-muted-foreground`; selected: `border-primary bg-accent` (`border-ring` in dark) plus `Check` 20px in `text-accent-foreground`. Reasons: "O link não funciona", "O grupo está lotado" (only for active groups), "O grupo não está mais lotado" (only for full groups), "Spam ou conteúdo abusivo", "Quero remover meu grupo".
- Branches: broken link shows a "Tenho / Não tenho" segmented toggle (same control as Grupo/Canal) and, for "Tenho", a required "Novo link ou código do convite" field and an optional phone. "Não tenho", full and not-full submit with no extra field. Abuse shows an optional "Detalhes (opcional)" textarea (10 to 300) and optional phone. Takedown shows the checkbox "Sou administrador deste grupo ou canal.", a required phone ("Seu WhatsApp (para confirmar que você é admin)") with consent, and a required "Motivo da remoção" textarea (10 to 300).
- Pre-selected variants: "Avisar que não está mais lotado" opens with "O grupo não está mais lotado" selected; "Enviar novo link" opens with the broken-link reason and "Tenho" selected. Submit labels: "Avisar que não está lotado", "Enviar link novo", "Enviar denúncia", "Pedir remoção", all with `Flag` 16px.
- Footer entry ("Pedir atualização ou remoção"): first step is a searchable listing combobox, label "Grupo ou canal", placeholder "Buscar pelo nome". Options are 56px: name, status badge or Channel chip at the end, category on a second line in `text-xs text-muted-foreground`. Primary "Continuar" is disabled until one is chosen, then the flow continues as above with the group pinned.
- On `GROUP_STATUS_CHANGED` the reasons are recomputed and a neutral notice explains: "O estado do grupo mudou. Escolha o motivo de novo."

## Explanations and legend

- Info trigger: a 44x44 button (negative margins keep the row compact) with a 20px round holder and `Info` 16px in `text-muted-foreground`, hover `text-foreground` and holder `bg-muted`. `aria-label` "O que significa <selo>", `aria-expanded`. It follows the status badge and the ownership badge in the detail.
- Legend: Ghost icon button 44x44 at the end of the filter bar, `CircleHelp` 20px, `aria-label` "Legenda dos selos".
- Content: `Popover` (`bg-popover border border-border-strong rounded-lg p-3 text-[13px] leading-[18px] max-w-[300px]`), a `dl` with terms in `font-semibold` and definitions in `text-muted-foreground`. Opens on tap or Enter, closes on Escape or outside tap, focus returns to the trigger. No hover tooltips. Status copy: Ativo "Aberto para entrar."; Lotado "Chegou ao limite de participantes do WhatsApp. Se houver vaga, avise a gente."; Link quebrado "O convite expirou. Você pode enviar um link novo." Ownership copy: see Administration labels. Canal "Transmissão de mão única do WhatsApp. Você segue para receber novidades e não tem limite de membros."

## About and rules modal

Modal container with a scrolling body and the sticky header. Blocks separated by `border-b border-border pb-3`, headings `text-[15px] font-semibold`, text `text-sm leading-[21px] max-w-prose`, rules as a `ul` with 4px gaps. Order: Sobre, Aviso, Regras da comunidade, Privacidade (`id` anchor for the Privacy links). Five rules, none emphasized, and no admin-only rule (the suggestion flow carries it): "Só grupos e canais de WhatsApp."; "Não são aceitos grupos vinculados a iniciativas privadas que lucram com a comunidade estudantil."; "Nada de spam, ódio, assédio, conteúdo adulto ou violência."; "Veja a lista antes de enviar. Só envie um segundo grupo igual se o listado estiver lotado."; "Não faça denúncias falsas nem envios automáticos." Privacy states what is kept (group data, the WhatsApp number with the recorded consent, a hashed IP for abuse control), that only UFMGrupos admins see it, that it is deleted for good once the request is handled, and the contact address from `VITE_CONTACT_EMAIL`. A full-width Secondary "Fechar" ends the body.

## Toasts

Sonner, bottom center, `w-[min(356px,calc(100vw-32px))]`, `bg-popover text-popover-foreground border border-border-strong rounded-lg px-3.5 py-3 text-sm`, `CircleCheck` 18px in `status-success` (`Info` in `text-status-danger` for the clipboard fallback). `role="status"`, no close button, dismisses after 4s, enters with an 8px rise in 200ms. Toasts only confirm short actions (copy). Form errors never use toasts.

## New locale keys

Keys the MVP surfaces add to `src/locales/pt-BR.json`, grouped by area. Text is in the sections above.

| Area      | Keys                                                                                                                                                                                                                 |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `header`  | `suggest`, `suggestShort`, `suggestAria`, `themeToLight`, `themeToDark`                                                                                                                                              |
| `join`    | `retry`, `errors.generic`, `errors.turnstile`, `errors.rateLimited`, `errors.network`, `errors.notAvailable`                                                                                                         |
| `suggest` | `title`, `chooseTitle`, `chooseDescription`, `admin.*`, `member.*`, `idea.*`, `thanks.*`, `rules.*`, `warning`, `declaration.group`, `declaration.channel`, `submit`, `submitIdea`, `sending`, `falseReports`        |
| `fields`  | `name`, `category`, `categoryPlaceholder`, `categoryCreate`, `invite`, `inviteHint`, `description`, `pitch`, `kind`, `kindGroup`, `kindChannel`, `counter`                                                           |
| `phone`   | `adminLabel`, `optionalLabel`, `country`, `searchCountry`, `visibleToAdmins`, `privacy`, `consent`, `invalid`                                                                                                        |
| `member`  | `message`, `messageLabel`, `copy`, `share`, `footnote`, `copied`, `copyFallback`                                                                                                                                     |
| `report`  | `title`, `reasons.*`, `haveNewLink`, `dontHaveNewLink`, `newLink`, `details`, `takedownAdmin`, `takedownReason`, `submit.*`, `footerPick`, `footerPlaceholder`, `continue`, `statusChanged`                          |
| `tips`    | `legend`, `infoLabel`, `status.*`, `ownership.*`, `channel`                                                                                                                                                          |
| `about`   | `title`, `about.*`, `disclaimer.*`, `rules.*`, `privacy.*`, `close`                                                                                                                                                  |
| `footer`  | `suggest`                                                                                                                                                                                                            |
| `admin`   | `login.*`, `shell.*`, `tabs.*`, `submissions.*`, `reports.*`, `undo.*`, `confirm.*`, `groups.*`, `editor.*`, `categories.*`, `errors.*`, `empty.*` |
| `errors`  | `formSummary`, one key per code in TR-1.4 (`alreadyListed`, `alreadySubmitted`, `rateLimited`, `turnstileFailed`, `invalidPayload`, `wrongLinkType`, `groupStatusChanged`, `network`) plus `generic` as the fallback |

## Focus and motion

- Focus ring: 2px `ring` outline with 2px offset on every focusable element, never removed. Card rows use `-outline-offset-2` inside their inset row; the accordion ring sits on its container.
- Hover and pressed color changes: 150ms. Pressed scale 0.97 to 0.98 on pills and buttons.
- Chevron 200ms, skeleton shimmer 1.4s loop, spinner 0.8s loop.
- `prefers-reduced-motion: reduce`: transitions and animations collapse to near zero, the shimmer and spinner are turned off. The loading label "Abrindo…" still communicates state.

## Icons (Lucide)

| Purpose                  | Icon                               | Size                   |
| ------------------------ | ---------------------------------- | ---------------------- |
| About                    | `Info`                             | 20                     |
| Search                   | `Search`                           | 18                     |
| Clear, close             | `X`                                | 16 (clear), 20 (close) |
| Selected pill            | `Check`                            | 14                     |
| Accordion                | `ChevronDown`                      | 18                     |
| Active                   | `CircleCheck`                      | 12                     |
| Full                     | `CircleAlert`                      | 12                     |
| Link broken              | `Link2Off`                         | 12                     |
| Nosso                    | `BadgeCheck`                       | 16 (card), 12 (badge)  |
| Channel                  | `Megaphone`                        | 12                     |
| Loading                  | `LoaderCircle`                     | 16                     |
| Reset, retry             | `RotateCcw`                        | 16                     |
| Expand all, collapse all | `ChevronsUpDown`, `ChevronsDownUp` | 18                     |
| Report                   | `Flag`                             | 16                     |
| Suggest, submit link     | `Plus`                             | 16                     |
| Theme toggle             | `Sun` (dark), `Moon` (light)       | 20                     |
| Back                     | `ArrowLeft`                        | 20                     |
| Admin choice             | `ShieldCheck`                      | 20                     |
| Member choice            | `Users`                            | 20                     |
| Idea choice              | `Lightbulb`                        | 20                     |
| Option chevron           | `ChevronRight`                     | 20                     |
| Copy message             | `Copy`                             | 16                     |
| Share on WhatsApp        | `Send`                             | 16                     |
| Phone privacy note       | `Lock`                             | 12                     |
| Legend, badge info       | `CircleHelp`, `Info`               | 20, 16                 |
| Segment selected, option | `Check`                            | 14, 16                 |
| Thank-you                | `CircleCheck`                      | 28                     |
| Updated on               | `Calendar`                         | 14                     |
| Category                 | `Folder`                           | 14                     |
| Inline error             | `TriangleAlert`                    | 16                     |
| Network error            | `WifiOff`                          | 28                     |
| Empty search             | `Search`                           | 28                     |

## Administration labels

`is_official` stays the data field. User-facing copy names who runs the listing: first-party listings are "Nosso" (detail badge, card icon text) and "Nossos" (filter pill), third-party listings are "De terceiros". Info tooltip text (FR-1.10): Nosso means created and moderated by the UFMGrupos team; De terceiros means managed by independent admins and listed as a community resource.

## Sample pt-BR copy

Ativo, Lotado, Link quebrado, Novo, Canal, Nosso, Nossos, De terceiros, Somente ativos, Grupos, Canais, Limpar filtros, Expandir tudo, Recolher tudo, Sobre e regras, Buscar grupos e canais, Limpar busca, Fechar, Categoria, Atualizado em, Entrar no grupo, Seguir canal, Abrindo…, Tentar de novo, Informar um problema, Avisar que não está mais lotado, Enviar novo link, Sugerir um grupo, Sugerir grupo, Sugerir, Voltar, Sou admin, Avise o admin, Copiar mensagem, Compartilhar no WhatsApp, Enviar para análise, Enviar ideia, Enviando…, Recebemos o seu pedido.

# Admin

Specs for `/admin` (FR-4.1 to FR-4.7, TR-1.3, TR-1.6, TR-4.8, TR-4.9). Everything above applies unless this part overrides it. No new token exists: admin uses the existing semantic tokens only. Design at 360px first (328px content), then 768px and 960px.

## Admin conventions

- **Container:** the page is a flex column with a fixed `h-dvh`: top bar, content (`overflow-y-auto`), bottom tab bar. Content padding is `p-4` below 768px and `p-6` from 768px. Lists are one column below 768px and two columns (`grid-cols-2 gap-3 items-start`) from 768px and three (`xl:grid-cols-3`) from 1280px. The admin container fills the window width; it has no max width.
- **No tables.** Every list is a stack of cards. Phone numbers never wrap (`whitespace-nowrap`), names wrap (`break-words text-pretty`), invite codes wrap anywhere (`break-all`), categories truncate on one line. Nothing scrolls sideways at 360px except the filter pill bar.
- **Danger outline button** (new variant of Button, built from existing tokens): `border-status-danger text-status-danger`, hover `bg-status-danger/10`, pressed `bg-status-danger/18 scale-[.98]`, disabled `opacity-50`, focus ring as every button. It is the only destructive style. A destructive button is always separated from the primary action by `mt-1 border-t border-border` plus `gap-2`, and it opens an AlertDialog where FR-4.6 requires one.
- **Switch** (shadcn `switch`): the whole row is the target, `min-h-11`, label `text-sm font-medium` plus an optional `text-[13px] text-muted-foreground` description, the track at the end. Track 44x26, `border-[1.5px] border-border-strong bg-secondary`; checked `bg-primary border-primary`. Thumb 19px, `bg-muted-foreground` off and `bg-primary-foreground` on, and the on thumb carries a `Check` 12px in `text-primary`, so state never relies on color alone. Hover `bg-muted` (off) or darkened 12% (on). Focus-visible: 2px `ring` outline, 2px offset, on the row. Disabled `opacity-50`.
- **Monospace** is used only for invite codes: `font-mono text-[13px] leading-[18px] bg-muted rounded-md px-1.5 py-0.5 break-all`.
- **Invite code link:** a code is always a link to its invite so the admin can check it. `a` with `target="_blank" rel="noopener noreferrer"`, `min-h-11 inline-flex items-center gap-2`, the code chip followed by `ExternalLink` 14px, `aria-label` "Testar o link de convite {{code}} (abre em outra aba)". Hover darkens the chip to `bg-secondary`. The URL is built from the stored code and the listing kind: `https://chat.whatsapp.com/<code>` for groups and `https://whatsapp.com/channel/<code>` for channels. Shown only to authenticated admins.
- **Badges** reuse the public set (Active, Full, Link broken, Channel, Nosso). Two additions: Removido (`b-gone`): `bg-muted text-muted-foreground border-border-strong border-dashed`, `Trash2` 12px; type chips (Grupo existente with `Users`, Ideia de grupo with `Lightbulb`, Grupo with `Users`): the Channel chip recipe.
- **Refreshing** never replaces the list: previous data stays, and a 2px `bg-ring` bar (35% wide, sliding, 1.1s) sits under the top bar with `role="status"` and `aria-label` "Atualizando". Under `prefers-reduced-motion` the bar is static. There is no skeleton on refresh, only on the first load.
- **Skeleton:** three `a-card` shaped blocks (22px, 18px, 96px, 44px bars) with the 1.4s shimmer, `aria-busy="true"` on the list.

## Shell

- **Top bar:** `min-h-14 border-b border-border bg-background`, `pl-4 pr-1` (`pl-6 pr-3` from 768px), title `text-lg font-semibold` truncated, then three Ghost icon buttons 44x44, icon 20px: `ExternalLink` (`aria-label` "Abrir o diretório público"), the theme toggle (public spec), `LogOut` (`aria-label` "Sair"). 180px remain for the title at 360px. Sticky, solid.
- **Bottom tab bar (below 768px):** `h-14` plus the safe-area inset, `border-t border-border bg-card`, four equal tabs, each at least 44px wide and 56px high, icon 20px over a `text-xs font-medium` label, `gap-0.5`: Submissões (`Inbox`), Problemas (`Flag`), Grupos (`List`), Categorias (`Folder`). Inactive `text-muted-foreground`; hover `bg-muted`; pressed `bg-secondary`; focus ring inside the tab (`-outline-offset-4`). Selected: `text-foreground font-semibold` plus a 3px `bg-primary` bar on the top edge (18% inset on each side), so it does not rely on color alone. `aria-current="page"`.
- **Pending badge:** on the icon's top right, `h-5 min-w-5 rounded-full bg-primary px-1.5 text-xs font-semibold tabular-nums text-primary-foreground`, `ring-2 ring-card` cutout, shows the number and "99+" above 99, absent at zero. The tab `aria-label` carries the count ("Submissões, 7 pendentes").
- **Tab row (768px and up):** the same tabs become a row under the top bar, `min-h-12 px-3.5 text-sm`, icon 18px beside the label, the badge inline after the label, and the selected marker is a 3px bottom bar.
- Counts refresh on load, on window focus and every 60 seconds (FR-4.5). The browser tab title does not change.
- **Toasts** sit bottom center, `bottom-[calc(3.5rem+0.5rem+env(safe-area-inset-bottom))]` below 768px (8px above the tab bar) and `bottom-4` from 768px.
- The tab labels are "Submissões", "Problemas", "Grupos" and "Categorias". "Problemas" replaces the "Reports" label of FR-4.5, because "denúncia" is reserved for spam and abuse.

## Login (FR-4.1)

- Centered column, `px-4 py-6`: wordmark with a muted "Admin" suffix (`text-sm font-medium text-muted-foreground`), then a card `w-[min(400px,100%)] rounded-lg border border-border bg-card p-5 gap-4`, then a Ghost "Voltar ao diretório" with `ArrowLeft` 20px.
- Card: title "Entrar no painel" (`text-lg font-semibold`), E-mail input (`type="email"`, `autocomplete="username"`), Senha as a phone-style group: input plus a 44x44 Ghost `Eye` or `EyeOff` toggle (`aria-label` "Mostrar senha" or "Ocultar senha"), full-width Primary "Entrar".
- **Loading:** fields and button disabled, `aria-busy`, `LoaderCircle` and "Entrando…", typed values kept, button width unchanged.
- **Failure:** danger notice above the fields, `role="alert"`: "E-mail ou senha incorretos." Values kept. The message is the same whatever the cause.
- **Restoring session:** only a centered `LoaderCircle` 28px and "Verificando sua sessão…" in `text-muted-foreground`, `role="status"`. The form is not rendered until the session check ends, so it never flashes.
- **Unauthorized:** the dashed panel with `ShieldAlert` 28px, title "Esta conta não tem acesso", body "Você entrou como {{email}}, mas essa conta não é de administrador. Saia e entre com outra conta.", Primary "Sair" with `LogOut`, Outline "Voltar ao diretório" with `ArrowLeft`.

## Submissions queue (FR-4.3)

Order inside the content: `text-[13px] text-muted-foreground` count line ("{{count}} pedidos pendentes", `aria-live="polite"`), then the card list. Card: `rounded-lg border border-border bg-card p-3 gap-3`, in this order:

1. Chips: type (Grupo existente or Ideia de grupo) and Canal when it is a channel.
2. Name `text-[15px] leading-5 font-medium` and, beneath it, `Folder` 14px plus the category (`text-[13px] text-muted-foreground`). A category that does not exist yet reads "Nova categoria: {{name}}" in `text-accent-foreground font-medium`.
3. **Contact block** (when a number exists): `rounded-lg border border-border bg-muted p-3`, label `text-xs font-medium text-muted-foreground` with `User` 14px ("Contato do admin" for `existing_group`, "Contato" for `group_idea`), the number `text-[15px] font-medium tabular-nums`, a row with Outline "Abrir conversa" (`MessageCircle`, 44px, link `https://wa.me/<digits>`) and the "Tentar sem o 9" link (`text-[13px] underline underline-offset-4 text-muted-foreground`, `min-h-11`, shown only for Brazilian mobile numbers, TR-4.8), then, only when the consent flag is recorded, a `text-xs` note with `ShieldCheck` 14px: "Aceitou ser contatado(a) neste número." Without a number the card shows `Info` 14px and "Sem número informado." instead of the block.
4. Ghost "Ver detalhes" (`ChevronDown` 18px rotating, `aria-expanded`, 44px, left aligned). Folded content, a `dl` in two columns: Descrição, Convite (the invite code link, `existing_group` only) and Enviado em (`Intl.DateTimeFormat('pt-BR')`).
5. Actions, `gap-2`. `existing_group`: the Nosso switch row (default off, description "Criado e moderado pela equipe"), then full-width Primary "Aprovar" with `Check`. `group_idea`: no Approve. Then `border-t border-border`, then one full-width button: for `existing_group` the Danger outline "Descartar pedido" (`Trash2`), for `group_idea` an Outline (neutral) "Encerrar ideia" (`Check`), because closing an idea can mean discarding it or having handled it already.
- **Approve** runs the deferred action (see Undo). The `is_official` value is the switch state when Approve is tapped.
- **Empty:** dashed panel, `Inbox` 28px, title "Nenhum pedido pendente.", body "Quando alguém enviar um grupo ou uma ideia, o pedido aparece aqui." The tab badge is absent.
- **Loading** and **refreshing:** see Admin conventions.

## Problems queue (FR-4.4)

Grouped by target group. The group sections flow in CSS columns (one column below 768px, two from 768px, three from 1280px, `gap-4`, each section `break-inside-avoid`), so a tall group only pushes down its own column, and the report cards of one group stack inside it. Order reads down each column. Count line "{{reports}} relatos em {{groups}} grupos". Each group is a `section` with a header (`gap-1.5 px-0.5`): name `text-[15px] font-semibold` and its status badge on one row, then kind (Grupo chip or Canal chip) and `Folder` category. Below it, one card per report (card recipe above), in this order:

1. Chips: reason (see table) and, only for a takedown request, the claim chip "Declarou ser admin" (`ShieldCheck`). Other reasons carry no claim, since the reporter can be a member, an admin or someone who could not open the link. The claim is unverified information, never styled as a confirmation.
2. Invite links, on every report so the admin can check at once: when `new_invite_code` exists, label `text-xs font-medium text-muted-foreground` "Novo código de convite" and its invite code link; always, the label "Código atual" and the group's current invite code link.
3. Free text (abuse details, takedown reason) `text-[13px] leading-[18px]`.
4. Contact block (same as above, label "Contato", consent note when recorded).
5. `text-xs text-muted-foreground` "Enviada em {{date}}".
6. Actions, `gap-2`. A suggested Primary action when the reason has one, then `border-t border-border`, then Danger outline buttons.

| Reason chip (icon)                                  | Actions shown                                                                                                                                                                                                            |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| O link não funciona, with code (`Link2Off`)         | Primary "Aplicar novo link" (`Link`). Outline "Marcar como link quebrado" (`Link2Off`) only when the group is not already Link broken. Danger outline "Descartar relato".                                                |
| O link não funciona, no code                        | Primary "Marcar como link quebrado" when the group is not already broken. When it is, a `text-xs` note with `Info`: "O grupo já está como Link quebrado." and only "Descartar relato".                                   |
| Grupo lotado (`CircleAlert`), groups only           | Primary "Marcar como lotado" (`CircleAlert`), Danger outline "Descartar relato". Channels never receive this reason.                                                                                                     |
| Não está mais lotado (`CircleCheck`)                | Primary "Marcar como ativo" (`CircleCheck`), Danger outline "Descartar relato".                                                                                                                                          |
| Spam ou abuso (`Flag`)                              | Danger outline "Remover grupo da lista" (`Trash2`, opens the soft delete AlertDialog) and Danger outline "Descartar denúncia" (`X`).                                                                                     |
| Pedido de remoção (`Trash2`)                        | Danger outline "Remover grupo da lista" and Danger outline "Descartar relato".                                                                                                                                           |

"Remover grupo da lista" reads "Remover canal da lista" for channels. "Denúncia" is used only for spam and abuse. Only valid targets are ever rendered, and `full` is never a target for a channel.

- **Empty:** dashed panel, `Flag` 28px, "Nenhum problema pendente.", body "Links quebrados, grupos lotados, abusos e pedidos de remoção aparecem aqui."

## Undo and confirmation (FR-4.6)

- **Deferred actions** (Aprovar, Aplicar novo link, Marcar como ativo, lotado ou link quebrado): the card leaves the list at once, with no placeholder or ghost row, and a toast starts. The server call is sent when the 8 seconds end. Undo restores the card at its original position. Leaving `/admin` sends every pending action immediately.
- **Undo toast:** the public toast surface (`bg-popover text-popover-foreground border border-border-strong rounded-lg`, `w-[min(356px,100%)] min-h-13`, `pl-3.5 pr-1`), `CircleCheck` 18px in `status-success`, message `text-sm` ("Aprovado.", "Novo link aplicado.", "Marcado como ativo.", "Marcado como lotado.", "Marcado como link quebrado."), the remaining seconds (`text-[13px] tabular-nums text-muted-foreground`, "8s" down to "1s", updated each second, not announced), and a "Desfazer" button: `min-h-11 px-3 rounded-md font-semibold text-accent-foreground`, hover `bg-accent`. A 3px `bg-ring` bar along the bottom edge empties in 8s linearly. Under `prefers-reduced-motion` the bar is hidden and the number alone shows the countdown. `role="status"`.
- **Stack:** toasts stack in a column, `gap-2`, newest at the bottom, each with its own countdown. At most 3 are shown; older ones collapse into a chip above them (`rounded-full border border-border-strong bg-popover px-2.5 py-1 text-xs font-medium`, "+{{count}} ação pendente").
- **Plain toasts** (saved, exported, removed) use the same surface without seconds, Undo or bar and dismiss after 4s.
- **AlertDialog** (shadcn), centered at every width, `w-[min(400px,100%)] rounded-lg border border-border-strong bg-card p-5 gap-4`, title `text-lg font-semibold`, description `text-sm text-muted-foreground`. Actions stack below 640px with Cancelar first (Outline, initial focus) and the confirm Primary second; from 640px they sit in a row, end aligned, Cancelar then confirm. Cancelar is always the first and easiest target.
- **Confirmations:** discard a submission "Descartar este pedido?" / "O pedido e o número de WhatsApp dele serão apagados para sempre." / "Descartar". Close an idea "Encerrar esta ideia?" / "A ideia e o número de WhatsApp dela serão apagados para sempre." / "Encerrar". Discard a report "Descartar este relato?" / "O relato e o número de WhatsApp dele serão apagados para sempre." / "Descartar" (spam or abuse: "Descartar esta denúncia?" / "A denúncia e o número de WhatsApp dela serão apagados para sempre."). Soft delete "Remover este grupo da lista pública?" / "Você poderá reativá-lo depois." / "Remover" (also shown when saving the editor with status Removido). Delete a category "Excluir esta categoria?" / "Nenhum grupo ou pedido usa esta categoria." / "Excluir".

## Groups manager (FR-4.2, FR-4.7)

- **Sticky region** (`sticky top-0 z-5 bg-background`, solid, padding as the page): a row with the search (public search spec, placeholder "Buscar grupos e canais") and a Primary icon button 44x44, `Plus`, `aria-label` "Novo grupo ou canal"; below it the filter pill bar (public spec: snap scroll, edge fade, no arrow buttons on touch). Pills in order, with 1px separators: Todos, Ativos, Lotados, Link quebrado, Removidos | Grupos, Canais | Nossos. Lotados is hidden while Canais is selected.
- **Result row:** count (`aria-live="polite"`, "{{count}} grupos e canais") and Ghost "Exportar grupos" (`Download`, 44px). While exporting it is disabled with `aria-busy`, `LoaderCircle` and "Exportando…", same width. Success toast: "Arquivo ufmgrupos-export-{{date}}.json baixado." Failure: danger notice above the list, `role="alert"`, "Não foi possível exportar. Tente de novo." with the button reading "Tentar de novo".
- **Group card** (a button, `min-h-18 rounded-lg border border-border bg-card p-3 gap-2`, hover `bg-muted`, pressed `bg-secondary`, focus ring): line 1 name (`text-[15px] font-medium`, two lines clamp) and the status badge; line 2 chips (Canal, Nosso) and the category in `text-[13px] text-muted-foreground` truncated; `ChevronRight` 20px at the end. A Removido card uses `border-dashed border-border-strong` and the Removido badge, never opacity alone.
- **Empty search:** dashed panel with `Search` 28px, "Nenhum grupo encontrado", body "Tente outros termos ou limpe os filtros.", Accent "Limpar filtros".

### Editor and create flow

- Drawer below 640px and Dialog from 640px (public modal container, `max-h-[94%]`). Header: title ("Editar grupo", "Editar canal", "Novo grupo ou canal") and Close 44x44. The body scrolls; the action row is sticky at the bottom (`border-t border-border bg-card p-3 gap-2`, Cancelar Outline and Salvar Primary, both `flex-1`), so it stays above the keyboard.
- Fields in order: Tipo (on create, the Grupo / Canal segmented control of the Suggest form, built on shadcn `toggle-group`; on edit, a read-only chip and the hint "O tipo não pode ser alterado."), Nome (counter x/100), Descrição (counter x/300), Categoria (creatable combobox of the Suggest form), "Link ou código de convite" (hint "Cole o link completo ou só o código. Só o código é guardado.", and an Outline "Abrir link" with `ExternalLink` below it, disabled while the field is empty), the Nosso switch, Status (shadcn `Select` trigger styled like the combobox trigger).
- Status options: Ativo, Lotado, Link quebrado, Removido. For channels Lotado is not rendered, with the hint "Canais não têm a opção Lotado." beside the open list.
- Saving applies at once, closes the editor and shows "Grupo salvo." Saving with status Removido first opens the soft delete AlertDialog. Create submits "Criar" and then shows the same toast.

## Categories manager (FR-4.2)

- Count line "{{count}} categorias", then a card list. Each card: row 1 the name (`text-[15px] font-semibold`, truncated) and a count badge (`h-5 min-w-6 rounded-full bg-secondary px-[7px] text-xs font-medium tabular-nums text-muted-foreground`, `aria-label` "{{count}} grupos"); row 2 four Outline icon buttons 44x44, icon 18px: `ArrowUp` ("Subir {{name}}") and `ArrowDown` ("Descer {{name}}") at the start, `Pencil` ("Renomear {{name}}") and `Trash2` ("Excluir {{name}}", danger outline) at the end after a flexible spacer. The first category has Subir disabled and the last has Descer disabled (native `disabled`, `opacity-50`).
- **In use:** a `text-xs` note with `Info` 14px under the name, "Em uso por {{groups}} grupos e {{submissions}} pedido. Não pode ser excluída.", always visible, and Excluir is `aria-disabled="true"` with `opacity-50` and no action. The message is visible without tapping.
- **Rename inline:** the card turns into a form: label "Nome da categoria", the input (focused), and a row with Outline "Cancelar" and Primary "Salvar" (`Check`), both 44px, end aligned. Enter saves and Escape cancels. `CATEGORY_EXISTS`: field error under the input, `role="alert"`, input `border-status-danger` and `aria-invalid`, "Já existe uma categoria com esse nome." The typed text stays.
- Delete opens the AlertDialog above. Reordering applies at once and the moved row keeps focus on the pressed button.

## Admin error and empty states

- **RPC failure:** the item stays in place (a deferred action that fails returns its card to its position) and the card gets a danger notice at its top, `role="alert"`, with the readable message by code: generic "Não foi possível concluir. O item continua na fila. Tente de novo.", `INVITE_CODE_IN_USE` "Este código de convite já está em uso por outro grupo.", `CATEGORY_EXISTS` as above. Approve works again.
- **NOT_FOUND** (another admin handled it): the card is replaced by a neutral notice (`bg-muted`, `Info`, `role="status"`) "Este pedido já foi tratado por outra pessoa. A fila foi atualizada." with a Ghost "OK" 44px that removes it.
- **Network error on first load:** the full-page error panel (`WifiOff` 28px, `role="alert"`), title "Não foi possível carregar a fila", body "Verifique sua conexão e tente de novo.", Primary "Tentar de novo".
- **Stale** (refresh fails while data is shown): the neutral notice above the list, "Os dados podem estar desatualizados. Não foi possível atualizar a fila agora."
- Unknown codes fall back to the generic message, as everywhere.

## Admin measured contrast

| Pair                                                                | Dark  | Light |
| ------------------------------------------------------------------- | ----- | ----- |
| `primary-foreground` on `primary` (tab count, Primary button)        | 5.88  | 5.88  |
| `muted-foreground` on `card` (inactive tab, notes)                   | 7.52  | 6.70  |
| `foreground` on `card` (selected tab)                                | 16.26 | 17.89 |
| `primary` on `card` (tab marker, switch on, 3:1)                     | 3.01  | 5.88  |
| `status-danger` on `card` (danger outline text and border)           | 6.13  | 6.42  |
| `status-danger` on danger outline hover (10% over `card`)            | 5.40  | 5.33  |
| `border-strong` on `card` (switch track off, 3:1)                    | 3.37  | 3.65  |
| `accent-foreground` on `popover` (Desfazer)                          | 7.72  | 7.95  |
| `ring` on `popover` (countdown bar, 3:1)                             | 5.67  | 5.88  |
| `status-success` on `popover` (toast icon, 3:1)                      | 10.17 | 7.13  |
| `muted-foreground` on `muted` (contact block labels, Removido badge) | 6.65  | 5.89  |

## Admin icons (Lucide)

| Purpose                           | Icon                                | Size  |
| --------------------------------- | ----------------------------------- | ----- |
| Tabs                              | `Inbox`, `Flag`, `List`, `Folder`   | 20, 18 in the row |
| Public site, sign out             | `ExternalLink`, `LogOut`            | 20    |
| Show or hide password             | `Eye`, `EyeOff`                     | 20    |
| Contact, claim                    | `MessageCircle`, `User`, `ShieldCheck` | 16, 14 |
| Unauthorized                      | `ShieldAlert`                       | 28    |
| Approve, close idea, save         | `Check`                             | 16    |
| Discard, remove, delete           | `Trash2`, `X`                       | 16, 18 |
| Apply new link, invite link       | `Link`, `ExternalLink`              | 16, 14 |
| Link broken, full, not full       | `Link2Off`, `CircleAlert`, `CircleCheck` | 16 |
| Spam or abuse                     | `Flag`                              | 12    |
| Details                           | `ChevronDown`                       | 18    |
| Move, rename                      | `ArrowUp`, `ArrowDown`, `Pencil`    | 18    |
| Export                            | `Download`                          | 16    |
| New group                         | `Plus`                              | 16    |
| Empty queues                      | `Inbox`, `Flag`                     | 28    |
| Nosso                             | `BadgeCheck`                        | 12    |
| Removido                          | `Trash2`                            | 12    |
