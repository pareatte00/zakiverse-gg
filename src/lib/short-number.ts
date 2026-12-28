const SIZES = [ [ 1e9, "b" ], [ 1e6, "m" ], [ 1e3, "k" ] ] as const

/** 9,999 stays as it is, then always one decimal: 21.2k, 5.0m. Rounds down, so nobody sees more than they have. */
export function shortNumber(amount: number) {
  const size = SIZES.find(([ from ]) => amount >= from)
  if (!size || amount < 10_000) return amount.toLocaleString("en-US")

  const [ from, letter ] = size

  return `${(Math.floor(amount / (from / 10)) / 10).toFixed(1)}${letter}`
}
