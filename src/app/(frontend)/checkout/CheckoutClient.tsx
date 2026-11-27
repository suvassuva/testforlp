'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  LocateFixed,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Trash2,
} from 'lucide-react'
import { type FormEvent, useEffect, useMemo, useState } from 'react'

import {
  CART_UPDATED_EVENT,
  clearCart,
  getCartItems,
  removeCartItem,
  type CartItem,
  updateCartItemQuantity,
} from '@/lib/cart'
import type { CheckoutBranch } from '@/lib/checkoutBranches'
import { formatGramLabel } from '@/lib/productPricing'

type CheckoutProfile = {
  address: string
  email: string
  name: string
  phone: string
}

type VisibleBranch = CheckoutBranch & {
  distanceKm?: number
}

export function CheckoutClient({
  branches,
  initialProfile,
  isLoggedIn,
}: {
  branches: CheckoutBranch[]
  initialProfile: CheckoutProfile | null
  isLoggedIn: boolean
}) {
  const router = useRouter()
  const [items, setItems] = useState<CartItem[]>([])
  const [branchSearch, setBranchSearch] = useState('')
  const [locationStatus, setLocationStatus] = useState('')
  const [origin, setOrigin] = useState<{ lat: number; lng: number } | null>(null)
  const [orderStatus, setOrderStatus] = useState<{
    message: string
    type: 'error'
  } | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const itemCount = useMemo(() => items.reduce((total, item) => total + item.quantity, 0), [items])
  const subtotal = useMemo(
    () => items.reduce((total, item) => total + getItemPrice(item) * item.quantity, 0),
    [items],
  )
  const visibleBranches = useMemo(
    () => getVisibleBranches(branches, branchSearch, origin),
    [branches, branchSearch, origin],
  )
  const gst = Math.round(subtotal * 0.03)
  const total = subtotal + gst

  useEffect(() => {
    const syncCart = () => setItems(getCartItems())

    syncCart()
    window.addEventListener(CART_UPDATED_EVENT, syncCart)
    window.addEventListener('storage', syncCart)
    return () => {
      window.removeEventListener(CART_UPDATED_EVENT, syncCart)
      window.removeEventListener('storage', syncCart)
    }
  }, [])

  const updateQuantity = (id: number | string, quantity: number) => {
    setItems(updateCartItemQuantity(id, quantity))
  }

  const removeItem = (id: number | string) => {
    setItems(removeCartItem(id))
  }

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus('Location is not available in this browser.')
      return
    }

    setLocationStatus('Reading current location...')
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setOrigin({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        })
        setBranchSearch('')
        setLocationStatus('Branches sorted by your current location.')
      },
      () => {
        setLocationStatus('Allow location access or search by area.')
      },
      { enableHighAccuracy: true, maximumAge: 60000, timeout: 10000 },
    )
  }

  const submitOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!isLoggedIn) return
    if (!items.length) {
      setOrderStatus({ message: 'Your cart is empty.', type: 'error' })
      return
    }

    setSubmitting(true)
    setOrderStatus(null)

    const formData = new FormData(event.currentTarget)
    formData.set('items', JSON.stringify(items))

    try {
      const response = await fetch('/api/orders', {
        body: formData,
        method: 'POST',
      })
      const data = (await response.json()) as { message?: string; orderNumber?: string }

      if (!response.ok) {
        throw new Error(data.message || 'Could not store order')
      }

      clearCart()
      setItems([])
      router.push('/my/orders')
    } catch (error) {
      setOrderStatus({
        message: error instanceof Error ? error.message : 'Could not store order',
        type: 'error',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="bg-white text-[#30231c]">
      <section className="container max-w-6xl py-10 md:py-14">
        <h1 className="font-[var(--font-poppins)] text-3xl font-extrabold tracking-tight text-[#a80e15] md:text-4xl">
          Checkout
        </h1>

        <div className="mt-7 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <section
            aria-labelledby="cart-summary-title"
            className="h-fit rounded-lg border border-[#edcf8e] bg-white"
          >
            <div className="p-4 sm:p-5">
              <h2
                className="font-[var(--font-poppins)] text-lg font-extrabold"
                id="cart-summary-title"
              >
                Cart
              </h2>

              {items.length > 0 ? (
                <div className="mt-4 grid gap-3">
                  {items.map((item) => (
                    <CartLineItem
                      item={item}
                      key={item.id}
                      onQuantityChange={updateQuantity}
                      onRemove={removeItem}
                    />
                  ))}
                </div>
              ) : (
                <div className="mt-4 rounded-lg border border-dashed border-[#edcf8e] bg-[#fffdf8] px-4 py-10 text-center">
                  <ShoppingCart className="mx-auto h-8 w-8 text-[#a80e15]" aria-hidden="true" />
                  <p className="mt-3 font-[var(--font-poppins)] font-extrabold">
                    Your cart is empty
                  </p>
                  <Link
                    className="mt-4 inline-flex h-10 items-center justify-center rounded-md bg-[#a80e15] px-4 text-sm font-bold text-white"
                    href="/buy-gold"
                  >
                    Continue Shopping
                  </Link>
                </div>
              )}
            </div>

            <div className="space-y-4 border-t border-[#edcf8e] bg-[#fff7dc] p-4 text-sm font-bold sm:p-5">
              <SummaryRow
                label="Items"
                value={`${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}
              />
              <SummaryRow label="Subtotal" value={formatCurrency(subtotal)} />
              <SummaryRow label="3% GST" value={formatCurrency(gst)} />
              <SummaryRow label="Payment" value="Branch Pickup" />
              <div className="flex items-center justify-between border-t border-[#e2c777] pt-4 font-[var(--font-poppins)] text-xl font-extrabold text-[#a80e15]">
                <span>Total</span>
                <span>{formatCurrency(total)}</span>
              </div>
            </div>
          </section>

          <section
            aria-labelledby="checkout-details-title"
            className="rounded-lg border border-[#edcf8e] bg-white p-4 sm:p-5"
          >
            <h2
              className="font-[var(--font-poppins)] text-lg font-extrabold"
              id="checkout-details-title"
            >
              Checkout Details
            </h2>

            {!isLoggedIn ? (
              <div className="mt-4 rounded-md border border-[#edcf8e] bg-[#fff7dc] px-4 py-3 text-sm font-bold text-[#7a3026]">
                Your cart is saved on this device. Login to continue checkout with these items.
              </div>
            ) : null}

            {orderStatus ? (
              <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-[#a80e15]">
                {orderStatus.message}
              </div>
            ) : null}

            <form className="mt-4 grid gap-4" onSubmit={submitOrder}>
              <Field defaultValue={initialProfile?.name} label="Name" name="name" required />
              <Field
                defaultValue={initialProfile?.phone}
                inputMode="tel"
                label="Mobile"
                name="mobile"
                required
              />
              <Field
                defaultValue={initialProfile?.email}
                inputMode="email"
                label="Email"
                name="email"
                required
                type="email"
              />
              <label className="grid gap-2 text-sm font-bold">
                Address
                <textarea
                  className={inputClassName}
                  defaultValue={initialProfile?.address}
                  name="address"
                  required
                  rows={4}
                />
              </label>
              <Field label="Landmark" name="landmark" />
              <label className="grid gap-2 text-sm font-bold">
                KYC Document
                <input
                  className="h-11 rounded-md border border-[#ddb96c] bg-white px-3 py-2 text-sm text-neutral-700 outline-none file:mr-3 file:rounded file:border file:border-neutral-300 file:bg-neutral-100 file:px-3 file:py-1 file:text-sm focus:border-[#a80e15] focus:ring-2 focus:ring-[#a80e15]/15"
                  accept="image/*"
                  name="kyc"
                  type="file"
                />
              </label>

              <fieldset className="grid gap-3">
                <legend className="font-[var(--font-poppins)] text-lg font-extrabold">
                  Payment Method
                </legend>
                <label className="flex h-12 max-w-72 items-center gap-2 rounded-md border border-[#edcf8e] px-3 text-sm font-bold">
                  <input defaultChecked name="paymentMethod" type="radio" value="branch-pickup" />
                  Branch Pickup
                </label>
              </fieldset>

              <fieldset className="grid gap-3">
                <legend className="font-[var(--font-poppins)] text-lg font-extrabold">
                  Nearest Branch
                </legend>
                <label className="grid gap-2 text-sm font-bold">
                  Search Branch
                  <input
                    className={inputClassName}
                    name="branchSearch"
                    onChange={(event) => {
                      setBranchSearch(event.target.value)
                      if (origin) setOrigin(null)
                    }}
                    placeholder="Search by area, city, or pincode"
                    type="search"
                    value={branchSearch}
                  />
                </label>
                <div className="flex flex-col gap-2">
                  <button
                    className="inline-flex h-11 w-fit items-center gap-2 rounded-md border border-[#edcf8e] px-4 text-sm font-extrabold text-[#8b3030] transition hover:bg-[#fff7dc]"
                    onClick={useCurrentLocation}
                    type="button"
                  >
                    <LocateFixed className="h-4 w-4" aria-hidden="true" />
                    Use Current Location
                  </button>
                  {locationStatus ? (
                    <p className="text-xs font-bold text-[#7b6d5c]">{locationStatus}</p>
                  ) : null}
                </div>

                <div className="grid max-h-72 gap-3 overflow-y-auto pr-1">
                  {visibleBranches.map((branch, index) => (
                    <label
                      className="grid cursor-pointer grid-cols-[auto_1fr] gap-3 rounded-md border border-[#edcf8e] bg-[#fffdf8] p-3 text-sm transition hover:bg-[#fff7dc]"
                      key={branch.id}
                    >
                      <input
                        className="mt-5"
                        defaultChecked={index === 0}
                        name="branch"
                        required
                        type="radio"
                        value={branch.branchId}
                      />
                      <span>
                        <span className="block font-[var(--font-poppins)] font-extrabold">
                          {branch.name}
                        </span>
                        <span className="mt-1 block text-xs font-bold leading-5 text-neutral-600">
                          {formatBranchAddress(branch)}
                        </span>
                        <span className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs font-bold text-neutral-700">
                          <span>{branch.phone}</span>
                          {'distanceKm' in branch && typeof branch.distanceKm === 'number' ? (
                            <span className="text-[#a80e15]">
                              {branch.distanceKm.toFixed(1)} km
                            </span>
                          ) : null}
                        </span>
                      </span>
                    </label>
                  ))}
                  {visibleBranches.length === 0 ? (
                    <div className="rounded-md border border-dashed border-[#edcf8e] bg-[#fffdf8] px-4 py-8 text-center text-sm font-bold text-neutral-500">
                      No branches matched your search.
                    </div>
                  ) : null}
                </div>
              </fieldset>

              {isLoggedIn ? (
                <button
                  className="mt-1 inline-flex h-12 w-fit items-center justify-center gap-2 rounded-md bg-[#a80e15] px-5 font-[var(--font-poppins)] text-sm font-extrabold text-white transition hover:bg-[#7f0910] disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={items.length === 0 || submitting}
                  type="submit"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  {submitting ? 'Storing Order...' : 'Checkout Securely'}
                </button>
              ) : (
                <Link
                  className="mt-1 inline-flex h-12 w-fit items-center justify-center rounded-md bg-[#a80e15] px-5 font-[var(--font-poppins)] text-sm font-extrabold text-white transition hover:bg-[#7f0910]"
                  href="/login?redirect=/checkout"
                >
                  Login to Checkout
                </Link>
              )}
            </form>
          </section>
        </div>
      </section>
    </main>
  )
}

function CartLineItem({
  item,
  onQuantityChange,
  onRemove,
}: {
  item: CartItem
  onQuantityChange: (id: number | string, quantity: number) => void
  onRemove: (id: number | string) => void
}) {
  const itemTotal = getItemPrice(item) * item.quantity

  return (
    <article className="rounded-lg border border-[#edcf8e] p-3">
      <div className="grid grid-cols-[88px_1fr] gap-4 sm:grid-cols-[108px_1fr_auto]">
        <div className="relative h-28 overflow-hidden rounded-md bg-[#160d08] sm:h-32">
          <Image
            alt={item.name}
            className="object-cover"
            fill
            sizes="108px"
            src={item.image || '/jewellary/999_24k_coin.jpg'}
          />
        </div>

        <div className="min-w-0">
          <h3 className="font-[var(--font-poppins)] text-base font-extrabold text-[#2b1b12]">
            {item.name}
          </h3>
          <p className="mt-2 text-sm font-medium text-neutral-500">
            {item.purity}
            {item.gram ? ` | ${formatGramLabel(item.gram)}` : ''}
          </p>
          <p className="mt-2 line-clamp-2 max-w-sm text-sm leading-6 text-neutral-500">
            {item.description}
          </p>

          <div className="mt-4 flex items-center justify-between gap-3 sm:hidden">
            <QuantityControl item={item} onQuantityChange={onQuantityChange} />
            <p className="font-[var(--font-poppins)] text-lg font-extrabold text-[#a80e15]">
              {formatCurrency(itemTotal)}
            </p>
          </div>
        </div>

        <div className="col-span-2 flex items-center justify-between gap-4 sm:col-span-1 sm:flex-col sm:items-end">
          <button
            className="inline-flex items-center gap-1 rounded-full bg-[#fff8e8] px-3 py-1.5 text-xs font-bold text-[#8b3030] underline-offset-2 hover:underline"
            onClick={() => onRemove(item.id)}
            type="button"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Remove
          </button>
          <div className="hidden sm:block">
            <QuantityControl item={item} onQuantityChange={onQuantityChange} />
          </div>
          <p className="hidden font-[var(--font-poppins)] text-lg font-extrabold text-[#a80e15] sm:block">
            {formatCurrency(itemTotal)}
          </p>
        </div>
      </div>
    </article>
  )
}

const inputClassName =
  'w-full rounded-md border border-[#ddb96c] bg-white px-3 py-2 text-sm outline-none transition placeholder:text-neutral-400 focus:border-[#a80e15] focus:ring-2 focus:ring-[#a80e15]/15'

function Field({
  defaultValue,
  inputMode,
  label,
  name,
  placeholder,
  required = false,
  type = 'text',
}: {
  defaultValue?: string
  inputMode?: 'email' | 'tel'
  label: string
  name: string
  placeholder?: string
  required?: boolean
  type?: string
}) {
  return (
    <label className="grid gap-2 text-sm font-bold">
      {label}
      <input
        className={inputClassName}
        defaultValue={defaultValue}
        inputMode={inputMode}
        name={name}
        placeholder={placeholder}
        required={required}
        type={type}
      />
    </label>
  )
}

function QuantityControl({
  item,
  onQuantityChange,
}: {
  item: CartItem
  onQuantityChange: (id: number | string, quantity: number) => void
}) {
  return (
    <div className="inline-grid h-10 grid-cols-3 overflow-hidden rounded-md border border-[#ddb96c] bg-white">
      <button
        aria-label="Decrease quantity"
        className="flex w-9 items-center justify-center font-bold"
        onClick={() => onQuantityChange(item.id, item.quantity - 1)}
        type="button"
      >
        <Minus className="h-4 w-4" aria-hidden="true" />
      </button>
      <input
        aria-label="Quantity"
        className="w-10 border-x border-[#ddb96c] text-center text-sm font-bold outline-none"
        inputMode="numeric"
        onChange={(event) => onQuantityChange(item.id, Number(event.target.value))}
        value={item.quantity}
      />
      <button
        aria-label="Increase quantity"
        className="flex w-9 items-center justify-center font-bold"
        onClick={() => onQuantityChange(item.id, item.quantity + 1)}
        type="button"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  )
}

function getItemPrice(item: CartItem) {
  const price = Number(String(item.rate).replace(/[^\d.]/g, ''))
  return Number.isFinite(price) ? price : 0
}

function getVisibleBranches(
  branches: CheckoutBranch[],
  search: string,
  origin: { lat: number; lng: number } | null,
): VisibleBranch[] {
  const query = search.trim().toLowerCase()
  const filtered = query
    ? branches.filter((branch) =>
        [
          branch.branchId,
          branch.name,
          branch.address,
          branch.area,
          branch.city,
          branch.state,
          branch.pincode,
        ]
          .join(' ')
          .toLowerCase()
          .includes(query),
      )
    : branches

  if (!origin) return filtered

  return filtered
    .map((branch) => ({
      ...branch,
      distanceKm:
        typeof branch.latitude === 'number' && typeof branch.longitude === 'number'
          ? getDistanceKm(origin.lat, origin.lng, branch.latitude, branch.longitude)
          : undefined,
    }))
    .sort((first, second) => {
      const firstDistance = first.distanceKm ?? Number.POSITIVE_INFINITY
      const secondDistance = second.distanceKm ?? Number.POSITIVE_INFINITY
      return firstDistance - secondDistance || first.name.localeCompare(second.name)
    })
}

function getDistanceKm(fromLat: number, fromLng: number, toLat: number, toLng: number) {
  const earthRadiusKm = 6371
  const latDelta = toRadians(toLat - fromLat)
  const lngDelta = toRadians(toLng - fromLng)
  const fromLatRadians = toRadians(fromLat)
  const toLatRadians = toRadians(toLat)
  const a =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos(fromLatRadians) * Math.cos(toLatRadians) * Math.sin(lngDelta / 2) ** 2

  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function toRadians(value: number) {
  return (value * Math.PI) / 180
}

function formatBranchAddress(branch: CheckoutBranch) {
  return [branch.address, branch.area, branch.city, branch.state, branch.pincode]
    .filter(Boolean)
    .join(', ')
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-IN', {
    currency: 'INR',
    maximumFractionDigits: 0,
    style: 'currency',
  }).format(value)
}
