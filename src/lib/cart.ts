export const CART_STORAGE_KEY = 'attica_gold_cart'
export const CART_UPDATED_EVENT = 'attica-cart-updated'

export type CartProduct = {
  description: string
  gram: string
  id: number | string
  image: string
  name: string
  purity: string
  rate: string
  slug: string
  status?: number
}

export type CartItem = CartProduct & {
  quantity: number
}

function readCart(): CartItem[] {
  if (typeof window === 'undefined') return []

  try {
    const value = window.localStorage.getItem(CART_STORAGE_KEY)
    if (!value) return []

    const parsed = JSON.parse(value) as CartItem[]
    if (!Array.isArray(parsed)) return []

    return parsed.filter((item) => item.id && item.name && Number.isFinite(item.quantity))
  } catch {
    return []
  }
}

function writeCart(items: CartItem[]) {
  if (typeof window === 'undefined') return

  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items))
  window.dispatchEvent(new Event(CART_UPDATED_EVENT))
}

export function getCartItems() {
  return readCart()
}

export function getCartCount() {
  return readCart().reduce((total, item) => total + item.quantity, 0)
}

export function addCartItem(product: CartProduct) {
  const items = readCart()

  if (product.status !== undefined && product.status !== 1) {
    return items
  }

  const productId = String(product.id)
  const existing = items.find((item) => String(item.id) === productId)

  if (existing) {
    existing.quantity += 1
  } else {
    items.push({
      ...product,
      quantity: 1,
    })
  }

  writeCart(items)
  return items
}

export function updateCartItemQuantity(id: number | string, quantity: number) {
  const normalizedQuantity = Math.max(1, Math.floor(quantity) || 1)
  const items = readCart().map((item) =>
    String(item.id) === String(id) ? { ...item, quantity: normalizedQuantity } : item,
  )

  writeCart(items)
  return items
}

export function removeCartItem(id: number | string) {
  const items = readCart().filter((item) => String(item.id) !== String(id))
  writeCart(items)
  return items
}

export function clearCart() {
  writeCart([])
}
