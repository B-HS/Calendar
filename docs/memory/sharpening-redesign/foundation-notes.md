# Sharpening 재디자인 기반 — 결과와 화면 묶음용 메모 (2026-12-15)

기반 단계(layout-spec.md 11-1 의 F-1 ~ F-11) 결과다. 커밋 `0c40353`. 화면 묶음(A · B · C1 · C2 · D · E)은 이 위에서 작업한다. 내용은 기반 담당 에이전트의 보고를 그대로 옮긴 것이다.

## 바뀐 파일

- `app/globals.css`
- `app/layout.tsx`
- `shared/ui/theme-provider.tsx`
- `shared/ui/color-picker.tsx`
- `shared/constant/color.ts`
- `shared/constant/ai.ts`
- `entities/calendar/types.ts`
- `shared/lib/i18n.ts`
- `shared/ui/popover-anchor.tsx` (신설)
- `shared/ui/group-swatch.tsx` (신설)
- `shared/ui/swatch-radio-item.tsx` (신설)
- `shared/constant/app.ts` (신설)

## 검증

- tsc: bunx tsc --noEmit: 0 errors, same as baseline.
- test: bun test: 109 pass, 0 fail, 373 expect() calls. Expect calls rose from 349 because the non-empty string check now covers 8 new keys in 3 locales (24 more). The test that compares the key sets of ko, en and ja passes.
- build: bun run build (Next 16.4.6, Turbopack): passes, all 5 routes generated. The cacheComponents/partialPrefetching warning comes from the existing next.config. In the built CSS: --sp-background, --sp-radius-control, data-palette=neutral and data-radius=micro are present; .bg-red-500, .bg-slate-400 and --color-red-500 are generated; .tabular-nums is present; the swatch ring, offset and indicator-hiding rules are present.
- eslint: bunx eslint on the 11 changed and new TS/TSX files: exit 0, no warnings. globals.css is not an eslint target; it was formatted with prettier. prettier --write was run on all 12 files.

## 화면 묶음이 알아야 할 것

1. GroupSwatch (import from '@/shared/ui/group-swatch'): FC<{ colorClass?: string; className?: string }>. Renders <span aria-hidden='true'> with size-2.5 shrink-0 rounded-none, colored by colorClass ?? GROUP_COLOR_FALLBACK. Change the size through className (cn merges it). The fallback uses ??, so an empty string '' does not fall back.
2. SwatchRadioItem (import from '@/shared/ui/swatch-radio-item'): FC<{ value: string; colorClass: string; label: string; className?: string }>. It must be rendered inside the package RadioGroup ('@sharpening/shadcn/components/radio-group'), because it uses the Radix context. For a group choice in the edit popover, pass value={group.id}, colorClass={group.color} and label={group.name}.
3. SwatchRadioItem draws the selection as ring-1 ring-foreground with ring-offset-2 and ring-offset-popover. The offset gap is popover-colored, so on a bg-card or bg-background surface pass className='data-[state=checked]:ring-offset-card' (or the matching token). The ring reaches 3px outside the 24px box, so its parent must not clip that area with overflow-hidden or zero padding.
4. Package RadioGroup defaults to 'grid gap-2'. Pass className='flex flex-wrap gap-1.5' or similar to override it. Package RadioGroupItem always renders a center dot (Indicator); SwatchRadioItem already hides it. A plain RadioGroupItem keeps the dot and colors its check with primary.
5. ColorPicker (import from '@/shared/ui/color-picker'): props unchanged, { value?: string; onChange: (color: EventColor) => void; label?: string }. If value is undefined, '' or outside the 9 colors, nothing is checked and the stored value is untouched, so D-20's useState<string> works without a cast. onChange fires only with an EventColor.
6. ColorPicker keyboard behavior is now Radix radio: Tab enters the group once, and arrow keys move focus and select. The arrow keys bubble through React portals up to the grid's onKeyDown, so C1's D-10 guard (return early when e.target is not a DOM descendant of the grid) is required for the edit popover and form.
7. PopoverAnchor (import from '@/shared/ui/popover-anchor'): FC<ComponentProps<typeof RadixPopover.Anchor>>. To anchor at the pointer, pass virtualRef={{ current: { getBoundingClientRect: () => DOMRect.fromRect({ x, y, width: 0, height: 0 }) } }}. Use it inside the package Popover (there is a single radix-ui 1.8.4 copy, so the context is shared). The package exports no PopoverAnchor, PopoverTitle or PopoverHeader.
8. New constants in '@/shared/constant/color': GROUP_COLOR_FALLBACK = 'bg-slate-400'; EVENT_COLOR_LABEL (satisfies Record<EventColor, string>: 빨강, 주황, 호박, 초록, 에메랄드, 파랑, 남색, 보라, 분홍); isEventColor(value: string): value is EventColor. EVENT_COLORS and EventColor are unchanged. Replace the 'bg-slate-400' literals in your files with GROUP_COLOR_FALLBACK. Tailwind still generates the class because the literal remains in color.ts.
9. APP_NAME = 'bcalendar' is exported from '@/shared/constant/app' (for the D-8 brand cell). AI_PANEL_INLINE_MEDIA_QUERY = '(min-width: 64rem)' is exported from '@/shared/constant/ai' (lg, D-2).
10. New locale keys: locale.prevMonth, nextMonth, openSidebar, close, calendarNavigation, calendarGrid, resizeStart and resizeEnd (ko/en/ja). A bundle that needs another key must add it to CalendarLocale in entities/calendar/types.ts and to all three of ko, en and ja together. tests/features/calendar/lib/i18n.test.ts checks that the key sets match and that no string is empty.
11. D-19: body has tabular-nums and every element, portals included, inherits it. Do not add tabular-nums per surface just for that. The old global '* { tabular-nums }' rule is gone. Theme @layer base applies border-border and outline-ring/50 to everything, and bg-background, text-foreground, font-sans and antialiased to html and body.
12. Transition period: tw-animate-css and shadcn/tailwind.css are still imported so the old shared/ui files keep working. New code must use bracket variants (data-[state=open]:, data-[disabled]:) and not shorthands like data-open:, data-checked: or data-disabled:. Use animate-sp-* animations and not animate-in or fade-in-0. The cleanup gate (CM 4-4) counts any shorthand or tw-animate class left behind.
13. Root providers: the package Toaster is mounted in app/layout.tsx with no props. Do not add richColors or toastOptions anywhere, and leave the toast() calls as they are. TooltipProvider (200ms) is at the root, so do not add a local one.
14. Default values that changed in this step: reset.css sets body to 12px with line-height 1.42, so text without a size class shrinks from 16px. The html and body scrollbars are hidden. rounded-xs is now the 1px thumb radius, so use rounded-[var(--sp-radius-control)] for controls and swatches. shadow-2xs through shadow (base) are none. With neutral, primary is white in dark mode and near-black in light mode. With no data-theme set, :root shows dark tokens.
15. Fonts: next/font is removed, so --font-korean no longer exists. font-sans, font-heading and font-mono map to --sp-font-*, which is why the old dialog, drawer and popover titles that use font-heading still work. public/fonts/*.woff2 are now unused but remain until the cleanup step.

## 문서와 다르게 한 것

- The task asks for contracts K-F1 to K-F3, but K-F3 does not exist. layout-spec 11-3 has only K-F1 (component signatures from F-4 to F-7, stored color strings passed unchanged) and K-F2 (height contract), and grep finds no K-F3 anywhere in docs/. — Both existing contracts are implemented. K-F2 is a height contract for the screen bundles, so the foundation has nothing to implement for it.
- body gets only className='tabular-nums'. antialiased is not added. — @layer base in @sharpening/shadcn/theme.css already applies 'font-sans antialiased' to html and body (component-mapping 4-2 says the same). Adding it to body would do nothing.
- SwatchRadioItem keeps the package's data-[state=checked]:border-transparent override even though border-transparent is already in the base class. The center dot is hidden with the arbitrary variant [&>[data-slot=radio-group-indicator]]:hidden. — D-14 asks for this. Without the checked-state override, tailwind-merge keeps the package's data-[state=checked]:border-primary. The package RadioGroupItem always renders the Indicator and accepts no option to turn it off, so a class is the only way to hide it without editing the package.

## 확인하지 못한 것 (화면 확인 단계로 넘김)

- Not checked in a browser (dev server not started, as instructed): whether the 1px border-ring focus on a 24px colored swatch is visible enough against the brighter group colors; whether the 1px foreground selection ring at offset 2 reads clearly in light and dark mode; whether the html element gets the right class and data-theme for light, dark and system (with the d hotkey); how the package Toaster looks.
- Radix RadioGroup with value='' and no checked item: the code shows no item is checked and Tab lands on the first swatch, but screen-reader announcement was not checked.
- Whether the Pretendard-family --sp-font-sans actually loads in production, or falls back to the system font because it is not bundled.
