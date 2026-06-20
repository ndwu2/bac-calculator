import { useMemo, useState } from 'react'
import { totalBac } from './bac.js'
import './App.css'

const STORAGE_KEY = 'bac-calc-state'

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {}
  } catch {
    return {}
  }
}

const saved = load()

const EMPTY_DRINK = { amount: '1', oz: '12', abv: '5', hoursAgo: '0' }

// Rough guidance bands for the status label / color.
function status(bac) {
  if (bac >= 0.08) return { label: 'Over 0.08 limit', cls: 'danger' }
  if (bac >= 0.05) return { label: 'Impaired', cls: 'warn' }
  if (bac > 0) return { label: 'Some alcohol', cls: 'ok' }
  return { label: 'Sober', cls: 'sober' }
}

export default function App() {
  const [sex, setSex] = useState(saved.sex ?? 'male')
  const [weightLbs, setWeightLbs] = useState(saved.weightLbs ?? '160')
  const [drinks, setDrinks] = useState(saved.drinks ?? [])
  const [form, setForm] = useState(EMPTY_DRINK)

  const profile = { sex, weightLbs: Number(weightLbs) || 0 }

  const bac = useMemo(
    () =>
      totalBac(
        drinks.map((d) => ({
          amount: Number(d.amount),
          oz: Number(d.oz),
          abv: Number(d.abv),
          hoursAgo: Number(d.hoursAgo),
        })),
        profile,
      ),
    [drinks, sex, weightLbs],
  )

  const persist = (next) =>
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ sex, weightLbs, drinks, ...next }),
    )

  function addDrink(e) {
    e.preventDefault()
    const next = [...drinks, { ...form, id: crypto.randomUUID() }]
    setDrinks(next)
    setForm(EMPTY_DRINK)
    persist({ drinks: next })
  }

  function removeDrink(id) {
    const next = drinks.filter((d) => d.id !== id)
    setDrinks(next)
    persist({ drinks: next })
  }

  function reset() {
    setDrinks([])
    persist({ drinks: [] })
  }

  const st = status(bac)
  const upd = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  return (
    <div className="app">
      <header className={`bac ${st.cls}`}>
        <div className="bac-value">{bac.toFixed(3)}</div>
        <div className="bac-label">Estimated BAC · {st.label}</div>
      </header>

      <section className="profile">
        <label>
          Sex
          <select
            value={sex}
            onChange={(e) => {
              setSex(e.target.value)
              persist({ sex: e.target.value })
            }}
          >
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </label>
        <label>
          Weight (lbs)
          <input
            type="number"
            inputMode="numeric"
            value={weightLbs}
            onChange={(e) => {
              setWeightLbs(e.target.value)
              persist({ weightLbs: e.target.value })
            }}
          />
        </label>
      </section>

      <form className="entry" onSubmit={addDrink}>
        <label>
          Qty
          <input type="number" min="0" step="1" inputMode="numeric" value={form.amount} onChange={upd('amount')} />
        </label>
        <label>
          Oz
          <input type="number" min="0" step="0.5" inputMode="decimal" value={form.oz} onChange={upd('oz')} />
        </label>
        <label>
          ABV %
          <input type="number" min="0" step="0.5" inputMode="decimal" value={form.abv} onChange={upd('abv')} />
        </label>
        <label>
          Hrs ago
          <input type="number" min="0" step="0.25" inputMode="decimal" value={form.hoursAgo} onChange={upd('hoursAgo')} />
        </label>
        <button type="submit" className="add">Add</button>
      </form>

      <ul className="drinks">
        {drinks.length === 0 && <li className="empty">No drinks logged yet.</li>}
        {drinks.map((d) => (
          <li key={d.id}>
            <span>
              {d.amount}× {d.oz}oz @ {d.abv}% · {d.hoursAgo}h ago
            </span>
            <button onClick={() => removeDrink(d.id)} aria-label="Remove drink">✕</button>
          </li>
        ))}
      </ul>

      <button className="reset" onClick={reset} disabled={drinks.length === 0}>
        Reset
      </button>

      <p className="disclaimer">
        Estimate only. Do not use to decide whether to drive.
      </p>
    </div>
  )
}
