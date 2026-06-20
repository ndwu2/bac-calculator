// Widmark BAC estimation.
//
// Pure alcohol mass for one drink:
//   grams = amount * oz * ML_PER_OZ * (abv/100) * ETHANOL_DENSITY
//
// Per-drink BAC contribution (g/100mL), with zero-order elimination over the
// time since that drink was consumed:
//   bac_i = (grams / (weightGrams * r)) * 100 - BETA * hours_i
//
// Total BAC is the sum of contributions, floored at 0. This is an estimate
// only — never use it to decide whether to drive.

const ML_PER_OZ = 29.5735
const ETHANOL_DENSITY = 0.789 // g/mL
const BETA = 0.015 // average elimination rate, %BAC per hour
const LBS_PER_KG = 2.20462

// Widmark r factors (body-water distribution ratio).
const R_FACTOR = { male: 0.68, female: 0.55 }

export function drinkGrams({ amount, oz, abv }) {
  return amount * oz * ML_PER_OZ * (abv / 100) * ETHANOL_DENSITY
}

// BAC contribution of a single drink at `hoursAgo`, before flooring.
export function drinkBac(drink, { weightLbs, sex }, hoursAgo) {
  const weightGrams = weightLbs * (1000 / LBS_PER_KG)
  const r = R_FACTOR[sex] ?? R_FACTOR.male
  const peak = (drinkGrams(drink) / (weightGrams * r)) * 100
  return peak - BETA * hoursAgo
}

// Total current BAC across all drinks.
export function totalBac(drinks, profile) {
  const sum = drinks.reduce(
    (acc, d) => acc + Math.max(0, drinkBac(d, profile, d.hoursAgo)),
    0,
  )
  return Math.max(0, sum)
}
