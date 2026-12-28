// The one drop-down list of the app, on HeroUI's Select. Its label is for screen
// readers; the chosen option says the rest.
import { Header, ListBox, Select as HeroSelect } from '@heroui/react'

export type Option<T extends string> = { value: T; label: string }
export type OptionGroup<T extends string> = {
  group: string | null
  options: Option<T>[]
}

type Props<T extends string> = {
  label: string
  value: T
  options: Option<T>[] | OptionGroup<T>[]
  onChange: (value: T) => void
  className?: string
}

// «Todas» is the empty value, which cannot be a key of the list.
const EMPTY = '__empty__'
const toKey = (value: string) => value || EMPTY

const Item = ({ value, label }: Option<string>) => (
  <ListBox.Item id={toKey(value)} textValue={label}>
    {label}
    <ListBox.ItemIndicator />
  </ListBox.Item>
)

export default function Select<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: Props<T>) {
  return (
    <HeroSelect
      aria-label={label}
      className={className}
      value={toKey(value)}
      onChange={(key) => onChange((key === EMPTY ? '' : key) as T)}
    >
      <HeroSelect.Trigger>
        <HeroSelect.Value />
        <HeroSelect.Indicator />
      </HeroSelect.Trigger>
      <HeroSelect.Popover>
        <ListBox>
          {options.map((o, i) =>
            'options' in o ? (
              <ListBox.Section
                // Groups and options share one set of keys.
                key={`__group__${i}`}
                aria-label={o.group ?? label}
              >
                {o.group && <Header>{o.group}</Header>}
                {o.options.map((x) => (
                  <Item key={x.value} {...x} />
                ))}
              </ListBox.Section>
            ) : (
              <Item key={o.value} {...o} />
            ),
          )}
        </ListBox>
      </HeroSelect.Popover>
    </HeroSelect>
  )
}
