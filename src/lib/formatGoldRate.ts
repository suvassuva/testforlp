export function formatRateForDisplay(value: string | number) {
  const numericValue = Number(value)

  if (!Number.isFinite(numericValue)) {
    return '₹0'
  }

  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: Number.isInteger(numericValue) ? 0 : 2,
    style: 'currency',
    currency: 'INR',
  }).format(numericValue)
}
