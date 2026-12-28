// Class sets shared by buttons and fields. `button…` and `input` are HeroUI's own
// (@heroui/styles), so a plain <button>, <Link> or <input> looks like its components.
export const buttonPrimary = 'button button--primary'
export const buttonSecondary = 'button button--tertiary'
export const buttonDanger = 'button button--danger'
export const iconButton = 'button button--tertiary button--icon-only'
export const input = 'input w-full'
// Filters over a list: two columns on the phone, one line on the computer.
export const filterBar =
  'grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap'
export const filter = 'w-full min-w-0 sm:w-auto sm:min-w-40 sm:max-w-64'
export const card = 'rounded-2xl border border-line bg-card'
// One thing added to a list, so each stands on its own. `@container` lets what is
// inside arrange itself by the room it has.
export const itemBox =
  '@container relative rounded-xl border border-line bg-brand-soft/40 p-3'
// The picture of such a thing, in its top right corner; its text leaves the room.
export const itemThumb = 'absolute top-3 right-3'
