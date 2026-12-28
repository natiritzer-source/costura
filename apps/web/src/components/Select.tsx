// The one drop-down list of the app, on HeroUI's Select. It is written like the
// browser's: <option> and <optgroup> inside.
import {
  Children,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from 'react'
import { Header, ListBox, Select as HeroSelect } from '@heroui/react'

type Props = {
  value: string
  onChange: (value: string) => void
  // <option> and <optgroup>, as in a <select>.
  children: ReactNode
  className?: string
  disabled?: boolean
  autoFocus?: boolean
} & (
  | { id: string; label?: undefined } // Named by the page's label, with id `${id}-label`.
  | { id?: string; label: string }
)

type OptionProps = { value: string | number; children: ReactNode }
type GroupProps = { label: string; children: ReactNode }

// The empty value («Todas») cannot be a key of the list, and groups share one set
// of keys with the options.
const EMPTY = '__empty__'
const toKey = (value: string | number) => String(value) || EMPTY

const textOf = (children: ReactNode) => Children.toArray(children).join('')

const items = (children: ReactNode): ReactNode =>
  Children.toArray(children).map((child) => {
    if (!isValidElement(child)) return null
    if (child.type === 'optgroup') {
      const group = (child as ReactElement<GroupProps>).props
      return (
        <ListBox.Section key={`__group__${group.label}`}>
          <Header>{group.label}</Header>
          {items(group.children)}
        </ListBox.Section>
      )
    }
    const option = (child as ReactElement<OptionProps>).props
    const text = textOf(option.children)
    const key = toKey(option.value)
    return (
      <ListBox.Item key={key} id={key} textValue={text}>
        {text}
        <ListBox.ItemIndicator />
      </ListBox.Item>
    )
  })

export default function Select({
  id,
  label,
  value,
  onChange,
  children,
  className = 'w-full',
  disabled,
  autoFocus,
}: Props) {
  return (
    <HeroSelect
      aria-label={label}
      aria-labelledby={label ? undefined : `${id}-label`}
      className={className}
      placeholder="Sin elegir"
      value={toKey(value)}
      isDisabled={disabled}
      autoFocus={autoFocus}
      onChange={(key) => onChange(key === EMPTY ? '' : String(key ?? ''))}
    >
      <HeroSelect.Trigger id={id}>
        <HeroSelect.Value className="min-w-0 truncate" />
        <HeroSelect.Indicator />
      </HeroSelect.Trigger>
      <HeroSelect.Popover>
        <ListBox>{items(children)}</ListBox>
      </HeroSelect.Popover>
    </HeroSelect>
  )
}
