import { fieldStyles, labelStyles } from '../../utils/styles'

/**
 * Labelled search box. The label is always present for screen readers.
 * @param {{ id: string, label: string, value: string, onChange: (value: string) => void, placeholder?: string }} props
 */
export function SearchInput({ id, label, value, onChange, placeholder }) {
  return (
    <div>
      <label htmlFor={id} className={labelStyles}>
        {label}
      </label>
      <div className="relative">
        <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft">
          ⌕
        </span>
        <input
          id={id}
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          className={`${fieldStyles} pl-8`}
        />
      </div>
    </div>
  )
}

/**
 * Labelled native <select> (keyboard and screen-reader friendly out of the box).
 * @param {{ id: string, label: string, value: string, onChange: (value: string) => void,
 *           options: Array<{ value: string, label: string }> }} props
 */
export function SelectField({ id, label, value, onChange, options }) {
  return (
    <div>
      <label htmlFor={id} className={labelStyles}>
        {label}
      </label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className={fieldStyles}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}

/** Pill styling shared by the single- and multi-select chip rows. */
function chipClass(active) {
  return `rounded-full border px-3 py-1 font-mono text-xs font-medium uppercase tracking-wide transition-colors infinity:bevel infinity:font-sans infinity:normal-case infinity:tracking-normal ${
    active
      ? 'border-corporate bg-corporate text-on-corporate'
      : 'border-rule bg-paper text-ink-soft hover:border-corporate hover:text-ink infinity:bg-[#d4d0c8] infinity:text-[#111111]'
  }`
}

/**
 * Row of toggle chips where one option is active (like radio buttons).
 * Each chip is a button with aria-pressed, grouped under an accessible label.
 * @param {{ label: string, value: string, onChange: (value: string) => void,
 *           options: Array<{ value: string, label: string, count?: number, emoji?: string }> }} props
 */
export function FilterChips({ label, value, onChange, options }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={chipClass(active)}
          >
            {option.emoji && <span aria-hidden="true">{option.emoji} </span>}
            {option.label}
            {option.count != null && <span className="ml-1 opacity-75">({option.count})</span>}
          </button>
        )
      })}
    </div>
  )
}

/**
 * Row of toggle chips where any number of options can be on (like checkboxes), plus an
 * "all" chip that clears the selection. Nothing selected means "all".
 * @param {{ label: string, allLabel: string, values: string[], onChange: (values: string[]) => void,
 *           options: Array<{ value: string, label: string }> }} props
 */
export function MultiFilterChips({ label, allLabel, values, onChange, options }) {
  const toggle = (value) => onChange(values.includes(value) ? values.filter((item) => item !== value) : [...values, value])

  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      <button type="button" aria-pressed={values.length === 0} onClick={() => onChange([])} className={chipClass(values.length === 0)}>
        {allLabel}
      </button>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={values.includes(option.value)}
          onClick={() => toggle(option.value)}
          className={chipClass(values.includes(option.value))}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
