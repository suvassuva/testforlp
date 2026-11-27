'use client'

import { ShoppingCart } from 'lucide-react'
import { useState } from 'react'

import { showSuccessToast } from '@/lib/appToast'
import { addCartItem, type CartProduct } from '@/lib/cart'

export function AddToCartButton({
  className,
  disabled = false,
  disabledLabel = 'Sold Out',
  iconClassName = 'h-4 w-4',
  product,
}: {
  className: string
  disabled?: boolean
  disabledLabel?: string
  iconClassName?: string
  product: CartProduct
}) {
  const [added, setAdded] = useState(false)

  return (
    <button
      className={`${className} disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-600 disabled:hover:bg-neutral-300`}
      disabled={disabled}
      onClick={() => {
        if (disabled) return
        addCartItem(product)
        showSuccessToast({
          title: 'Success',
          description: `${product.name} added to cart.`,
        })
        setAdded(true)
        window.setTimeout(() => setAdded(false), 1600)
      }}
      type="button"
    >
      <ShoppingCart className={iconClassName} aria-hidden="true" />
      {disabled ? disabledLabel : added ? 'Added' : 'Add to Cart'}
    </button>
  )
}
