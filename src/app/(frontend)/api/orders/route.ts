import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'

import { parseUserSessionCookie, USER_SESSION_COOKIE } from '@/lib/adminAuth'
import type { CartItem } from '@/lib/cart'
import { storeKycDocument } from '@/lib/kycStorage'
import { createCheckoutOrder } from '@/lib/orders'

export async function POST(request: NextRequest) {
  const cookieStore = await cookies()
  const session = parseUserSessionCookie(cookieStore.get(USER_SESSION_COOKIE)?.value)

  if (!session) {
    return NextResponse.json({ message: 'Login required' }, { status: 401 })
  }

  const formData = await request.formData()
  const items = parseCartItems(String(formData.get('items') || '[]'))
  const kyc = formData.get('kyc')

  try {
    const kycDocumentPath = kyc instanceof File ? await storeKycDocument(kyc) : ''
    const order = await createCheckoutOrder({
      address: formValue(formData, 'address'),
      branchId: formValue(formData, 'branch'),
      branchSearch: formValue(formData, 'branchSearch'),
      email: formValue(formData, 'email'),
      items,
      kycDocumentPath,
      landmark: formValue(formData, 'landmark'),
      mobile: formValue(formData, 'mobile'),
      name: formValue(formData, 'name'),
      paymentMethod: formValue(formData, 'paymentMethod') || 'branch-pickup',
      userId: session.id,
    })

    return NextResponse.json(order)
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Could not store order' },
      { status: 400 },
    )
  }
}

function formValue(formData: FormData, key: string) {
  return String(formData.get(key) || '').trim()
}

function parseCartItems(value: string): CartItem[] {
  try {
    const parsed = JSON.parse(value) as CartItem[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}
