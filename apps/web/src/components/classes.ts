// Tailwind class sets shared by buttons and fields.
const focus =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'
export const buttonPrimary = `inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2 font-medium text-brand-ink hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 ${focus}`
export const buttonSecondary = `inline-flex items-center justify-center gap-2 rounded-lg border border-line bg-card px-4 py-2 font-medium text-ink hover:bg-brand-soft disabled:opacity-50 ${focus}`
export const buttonDanger = `inline-flex items-center justify-center gap-2 rounded-lg bg-red-700 px-4 py-2 font-medium text-white hover:bg-red-800 disabled:opacity-50 ${focus}`
export const iconButton = `inline-flex size-10 items-center justify-center rounded-lg border border-line bg-card text-ink hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-40 ${focus}`
export const input =
  'w-full rounded-lg border border-line bg-card px-3 py-2 text-ink placeholder:text-muted focus:border-brand focus:outline-2 focus:outline-brand/30'
export const card = 'rounded-xl border border-line bg-card'
// One thing added to a list, so each stands on its own. `@container` lets what is
// inside arrange itself by the room it has.
export const itemBox = '@container rounded-lg border border-line bg-bg/50 p-3'
