# Style guide

Visual and interaction specs for the public directory and every public MVP surface (FR-1.2 to FR-1.13, FR-2, FR-3). Admin has its own pass. Theme tokens live in `src/index.css`. Dark mode is the default, light mode is complete. Use semantic tokens only, never hex values in components. Tone is institutional-friendly: plain pt-BR, no emoji, restrained red.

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
| `primary` wordmark "Hub" on `background` (20px, 650, large text, 3:1)    | 3.25  | 5.64  |
| `foreground` on `muted` (member message box)                             | 14.37 | 15.72 |
| `muted-foreground` on `muted` (option descriptions on hover)             | 6.65  | 5.89  |
| `accent-foreground` on `accent` (Admin card icon)                        | 7.64  | 6.97  |
| `accent-foreground` on `card` (new category row)                         | 7.72  | 7.95  |
| `foreground` on `accent` (selected reason card)                          | 16.11 | 15.69 |
| `ring` on `card` (Admin card border: `ring` in dark, `primary` in light) | 5.67  | 5.88  |

## Copy rules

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

- Row 1 is a flex row, `gap-2`, `min-h-11`, inside a container-query wrapper (`@container`) with `px-4`. Order: wordmark (`mr-auto`, `whitespace-nowrap`, `text-xl font-semibold`, "Hub" in `text-primary`), Suggest pill, theme toggle, About.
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

- Join failure: a danger notice directly above the primary button, `mb-2` (8px gap), `role="alert"`, `rounded-lg border border-status-danger/40 bg-status-danger/10 p-3 text-[13px] text-foreground`, `TriangleAlert` 16px in `status-danger`. No button inside it. After a failure the primary button reads "Tentar de novo" with `RotateCcw` (there is no second retry button) and returns to "Entrar no grupo" or "Seguir canal" on the next attempt. During the retry the notice stays (so the button does not move under the finger) and the button shows its Loading state ("Abrindo…"). The notice changes only when the result arrives. Messages per reason: generic "Não foi possível abrir o convite. Tente de novo."; Turnstile "Não conseguimos confirmar que você é uma pessoa. Recarregue a página e tente de novo."; rate limit "Muitas tentativas seguidas. Espere um minuto e tente de novo."; network "Sem conexão. Verifique a internet e tente de novo."; not available "Este grupo não está mais disponível. Atualize a lista para ver o estado atual." (no retry: the primary stays disabled with its normal label).
- Form-level error (submit fails): the same danger notice at the top of the form, `role="alert"`, with the specific message for the code. Field errors: `text-[13px] leading-[18px] text-status-danger`, `TriangleAlert` 16px, directly under the field, linked with `aria-describedby`, and the field gets `aria-invalid` and `border-status-danger`. Errors show on blur after the first touch and update while typing; on submit all fields validate, focus moves to the first invalid field, and a summary notice "Corrija os campos destacados e envie de novo." appears at the top of the form in an `aria-live` region.
- Neutral form note: neutral notice (`bg-muted`, `role="note"`) for the admin notice, the false-report line and the pinned group chip.
- Notices (full, link broken, stale): `rounded-lg border p-3 text-[13px]`, icon 16px, `role="note"` or `role="status"`. Stale uses the neutral variant (`bg-muted border-border`, `Info` in `text-muted-foreground`): "Os dados podem estar desatualizados. Não foi possível atualizar a lista agora."
- Full-page error: dashed `border-border-strong` panel, `WifiOff`-style 28px icon (`Wifi` in the sample), title "Não foi possível carregar a lista", body "Verifique sua conexão e tente de novo.", primary "Tentar de novo". `role="alert"`.
- Empty search: same panel, `Search` 28px, title "Nenhum grupo encontrado", body "Tente outros termos ou limpe os filtros. Conhece um grupo que falta aqui?", secondary "Sugerir um grupo" with `Plus` (secondary because the header pill is the primary Suggest action, FR-1.7), next to the Accent "Limpar filtros" when a filter is active.
- Skeleton: `Skeleton` with a 1.4s shimmer, search disabled, `aria-busy` on the list.

## Footer

Static, at the end of the page, `border-t border-border px-4 pt-5 pb-7`. Links "Sobre e regras", "Sugerir um grupo", "Pedir atualização ou remoção", "Admin" (stacked below 640px, one row with `gap-6` from 640px): 44px high, `text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground`. Below, `text-xs` line: "Projeto independente de estudantes, sem vínculo com a UFMG."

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
- Admin declaration and contact consent are `Checkbox` rows (see Checkbox). Declaration text: "Declaro que sou administrador deste grupo, que concordo que ele seja listado no GroupHub e que ele segue as regras da comunidade (sem spam, ódio, conteúdo adulto ou violência)." Channel: "deste canal". Error "Marque a declaração para enviar." under it, box border `status-danger`.
- Submit: Primary, full width, `Plus` + "Enviar para análise". While in flight: disabled, `aria-busy`, `LoaderCircle` spinning, "Enviando…", all fields disabled, typed data kept. After a server error the button is enabled again and the specific error notice shows at the top (ALREADY_LISTED "Este grupo já está na lista. Procure pelo nome antes de enviar.").
- Above the submit: `text-[13px] text-muted-foreground` "Denúncias e envios falsos ou automáticos são ignorados e limitados."

**Checkbox row**: `min-h-11 gap-3 py-2.5`, the 44px hit area is the input itself (`size-11`, transparent, offset `-left-3`) over a visible 20px box. Box: `rounded-[5px] border-[1.5px] border-border-strong bg-card`; hover `bg-muted`; checked `bg-primary border-primary` with `Check` 14px `text-primary-foreground`; focus-visible 2px `ring` outline with 2px offset on the box; error `border-status-danger`; disabled `opacity-50`. Long labels wrap at `text-sm leading-5`; the box stays aligned to the first line.

**Phone input** (TR-1.12, FR-2.3): a single control, `rounded-lg border border-border-strong bg-card`, containing a country button (`BR` code chip, dial code, `ChevronDown`, 44px high, right divider `border-border-strong`, `aria-label` "País: Brasil +55") and a `type="tel"` input (`text-base`, no border). Brazil +55 preselected, auto-formatted as typed. Focus-within shows the input focus ring on the whole control. Invalid: `border-status-danger` plus the field error "Digite um número de WhatsApp completo e válido." Disabled: `opacity-50`. The country list is the combobox popover (search row, 44px options with the dial code right-aligned).

- Under the control: `text-[13px] text-muted-foreground`, `Lock` 12px, "Só visível para admins do hub." and an underlined "Privacidade" link that opens About & Rules at the Privacy block.
- Consent (TR-1.15): a Checkbox row below the note, rendered only while the number is non-empty, label "Concordo em ser contatado(a) pela equipe do GroupHub neste número sobre este pedido." It expands in 150ms (`grid-rows-[0fr]` to `grid-rows-[1fr]`, none under reduced motion) and pushes the content below down. Its wrapper is `aria-live="polite"`, so the label is announced when it appears. Clearing the number removes it and unchecks it. Required while visible.

**Member step** (title "Avise o admin", description "Quem lista o grupo ou canal é o admin. Já deixamos a mensagem pronta para você enviar."; no rules callout). Label "Mensagem para o admin", then a read-only box: `rounded-lg border border-border bg-muted p-3 text-sm leading-[21px]`, `tabindex="0"`, `select-all`, `max-w-prose`. It is plain text, no bubble, no tail, no WhatsApp green, so it never reads as a sent message. Message: "Oi! Sabia que dá para listar o nosso grupo no GroupHub, o diretório de grupos e canais de WhatsApp da UFMG feito por estudantes? Só o admin consegue enviar. Acesse {{url}}, toque em Sugerir um grupo e escolha Sou admin. É grátis e leva um minuto." Below, two full-width buttons stacked, `gap-2`: Primary "Compartilhar no WhatsApp" (`Send`), Outline "Copiar mensagem" (`Copy`). From 640px the box and buttons keep the 480px dialog width. Footnote `text-[13px] text-muted-foreground`: "Nada é enviado ao GroupHub neste passo. Você escolhe quem recebe a mensagem." Copy confirms with the toast "Mensagem copiada."; when the clipboard API is missing the text is selected and the toast reads "Texto selecionado. Copie manualmente."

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

Modal container with a scrolling body and the sticky header. Blocks separated by `border-b border-border pb-3`, headings `text-[15px] font-semibold`, text `text-sm leading-[21px] max-w-prose`, rules as a `ul` with 4px gaps. Order: Sobre, Aviso, Regras da comunidade, Privacidade (`id` anchor for the Privacy links). Five rules, none emphasized, and no admin-only rule (the suggestion flow carries it): "Só grupos e canais de WhatsApp."; "Não são aceitos grupos vinculados a iniciativas privadas que lucram com a comunidade estudantil."; "Nada de spam, ódio, assédio, conteúdo adulto ou violência."; "Veja a lista antes de enviar. Só envie um segundo grupo igual se o listado estiver lotado."; "Não faça denúncias falsas nem envios automáticos." Privacy states what is kept (group data, the WhatsApp number with the recorded consent, a hashed IP for abuse control), that only hub admins see it, that it is deleted for good once the request is handled, and the contact address from `VITE_CONTACT_EMAIL`. A full-width Secondary "Fechar" ends the body.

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

`is_official` stays the data field. User-facing copy names who runs the listing: first-party listings are "Nosso" (detail badge, card icon text) and "Nossos" (filter pill), third-party listings are "De terceiros". Info tooltip text (FR-1.10): Nosso means created and moderated by the GroupHub team; De terceiros means managed by independent admins and listed as a community resource.

## Sample pt-BR copy

Ativo, Lotado, Link quebrado, Novo, Canal, Nosso, Nossos, De terceiros, Somente ativos, Grupos, Canais, Limpar filtros, Expandir tudo, Recolher tudo, Sobre e regras, Buscar grupos e canais, Limpar busca, Fechar, Categoria, Atualizado em, Entrar no grupo, Seguir canal, Abrindo…, Tentar de novo, Informar um problema, Avisar que não está mais lotado, Enviar novo link, Sugerir um grupo, Sugerir grupo, Sugerir, Voltar, Sou admin, Avise o admin, Copiar mensagem, Compartilhar no WhatsApp, Enviar para análise, Enviar ideia, Enviando…, Recebemos o seu pedido.
