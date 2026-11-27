import { ValuationLeadForm } from '@/components/ValuationLeadForm'
import type { UserFormProfile } from '@/lib/userFormProfile'

export function BlogValuationForm({
  postId,
  userProfile,
}: {
  postId?: number | string | null
  userProfile?: UserFormProfile | null
}) {
  return (
    <div className="bg-[#fff2e5] px-5 py-7 md:px-6">
      <div className="text-center">
        <h2 className="whitespace-nowrap text-2xl font-bold tracking-tight text-neutral-950">
          Get Instant Valuation
        </h2>
        <p className="mt-2 text-xs text-neutral-500">
          Free evaluation · No obligation · Instant offer
        </p>
      </div>

      <ValuationLeadForm
        buttonLabel="Submit"
        fieldsId="valuation-form"
        formName="Blog Page"
        postId={postId}
        privacyText="Your details are safe and confidential"
        redirectTo="#valuation-form"
        userProfile={userProfile}
        variant="blog"
      />
    </div>
  )
}
