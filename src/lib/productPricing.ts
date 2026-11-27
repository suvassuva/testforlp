export type ProductPricingCategory = {
  id: number
  name: string
}

export type ProductPricingRates = {
  rate22k: string
  rate24k: string
}

const autoPricedCategoryNames = new Set([
  'gold bar',
  'gold bars',
  'gold coin',
  'gold coins',
  'gold jewellery',
  'gold jewelry',
])

export function getCategoryById<T extends ProductPricingCategory>(
  categories: T[],
  categoryId: string | number,
) {
  return categories.find((category) => String(category.id) === String(categoryId))
}

export function isAutoPricedGoldCategory(categoryName: string) {
  return autoPricedCategoryNames.has(normalizeCategoryName(categoryName))
}

export function normalizePurity(value: string) {
  const purity = value.trim().toLowerCase().replace(/\s+/g, '')

  if (purity === '22k') return '22K'
  if (purity === '24k') return '24K'

  return value.trim()
}

export function getAutoPuritySelectValue(value: string) {
  const purity = normalizePurity(value)
  return purity === '22K' || purity === '24K' ? purity : ''
}

export function parseGramValue(value: string) {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
}

export function sanitizeDecimalInput(value: string) {
  const sanitized = value.replace(/[^\d.]/g, '')
  const [integer = '', ...decimalParts] = sanitized.split('.')
  const decimal = decimalParts.join('')

  return decimalParts.length ? `${integer}.${decimal}` : integer
}

export function isValidDecimalValue(value: string) {
  return /^\d+(?:\.\d+)?$/.test(value.trim()) && Number(value) > 0
}

export function formatGramLabel(value: string) {
  const gram = value.trim()

  if (!gram) {
    return ''
  }

  return /\bg$/i.test(gram) ? gram.toUpperCase() : `${gram} G`
}

export function calculateAutoProductRate({
  categoryName,
  gram,
  purity,
  rates,
}: {
  categoryName: string
  gram: string
  purity: string
  rates: ProductPricingRates
}) {
  if (!isAutoPricedGoldCategory(categoryName)) {
    return ''
  }

  const normalizedPurity = normalizePurity(purity)
  const baseRate =
    normalizedPurity === '22K'
      ? Number(rates.rate22k)
      : normalizedPurity === '24K'
        ? Number(rates.rate24k)
        : 0
  const grams = parseGramValue(gram)

  if (!baseRate || !grams) {
    return ''
  }

  return formatProductRate(baseRate * grams)
}

function normalizeCategoryName(value: string) {
  return value.trim().toLowerCase().replace(/&/g, 'and').replace(/\s+/g, ' ')
}

function formatProductRate(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2)
}
