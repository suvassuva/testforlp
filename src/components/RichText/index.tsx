import { MediaBlock } from '@/blocks/MediaBlock/Component'
import {
  DefaultNodeTypes,
  SerializedBlockNode,
  SerializedHeadingNode,
  SerializedLinkNode,
  type DefaultTypedEditorState,
} from '@payloadcms/richtext-lexical'
import {
  JSXConvertersFunction,
  type JSXConverterArgs,
  LinkJSXConverter,
  RichText as ConvertRichText,
} from '@payloadcms/richtext-lexical/react'

import { BlogCtaBlock } from '@/blocks/BlogCta/Component'
import { CodeBlock, CodeBlockProps } from '@/blocks/Code/Component'
import { GoldRateWidget } from '@/blocks/GoldRate/Component'
import { FAQInlineBlock } from '@/blocks/FAQ/Section'
import { TableBlock } from '@/blocks/Table/Component'
import { isGoldRatePlaceholderText, STALE_IBJA_RATE_LINE } from '@/lib/goldRatePlaceholders'

import type {
  BannerBlock as BannerBlockProps,
  BlogCtaBlock as BlogCtaBlockProps,
  CallToActionBlock as CTABlockProps,
  GoldRateBlock as GoldRateBlockProps,
  FAQBlock as FAQBlockProps,
  MediaBlock as MediaBlockProps,
  TableBlock as TableBlockProps,
} from '@/payload-types'
import { BannerBlock } from '@/blocks/Banner/Component'
import { CallToActionBlock } from '@/blocks/CallToAction/Component'
import { cn } from '@/utilities/ui'
import { getArticleHeadingTag } from '@/lib/blogHeadings'

type NodeTypes =
  | DefaultNodeTypes
  | SerializedBlockNode<
      | CTABlockProps
      | MediaBlockProps
      | BannerBlockProps
      | BlogCtaBlockProps
      | CodeBlockProps
      | GoldRateBlockProps
      | FAQBlockProps
      | TableBlockProps
    >

// Collects the plain text of a serialized Lexical node tree, used to detect
// the agency's "live rate widget" placeholder text in legacy post content.
function collectNodeText(node: unknown): string {
  if (!node || typeof node !== 'object') return ''
  const record = node as { children?: unknown[]; text?: unknown }
  if (typeof record.text === 'string') return record.text
  return (record.children || []).map(collectNodeText).join(' ')
}

// Whether a paragraph is one of the placeholder "label" lines that should
// simply disappear once the real widget renders.
function isDroppedPlaceholderLine(text: string) {
  return (
    STALE_IBJA_RATE_LINE.test(text) ||
    /^display:$/i.test(text) ||
    /^(?:🔧\s*)?live gold rate widget$/i.test(text) ||
    /^(?:🔧\s*)?live rate widget placeholder$/i.test(text)
  )
}

const internalDocToHref = ({ linkNode }: { linkNode: SerializedLinkNode }) => {
  const { value } = linkNode.fields.doc!
  if (typeof value !== 'object') {
    throw new Error('Expected value to be an object')
  }
  const slug = value.slug
  return `/${slug}`
}

const createJSXConverters =
  (demoteH1: boolean): JSXConvertersFunction<NodeTypes> =>
  ({ defaultConverters }) => ({
    ...defaultConverters,
    ...LinkJSXConverter({ internalDocToHref }),
    ...(demoteH1
      ? {
          heading: ({ node, nodesToJSX }: JSXConverterArgs<SerializedHeadingNode>) => {
            const HeadingTag = getArticleHeadingTag(node.tag)
            return <HeadingTag>{nodesToJSX({ nodes: node.children })}</HeadingTag>
          },
        }
      : {}),
    // Legacy published posts contain the agency's literal placeholder text
    // where a live gold-rate widget belonged (a one-cell table, or a run of
    // paragraphs). Swap those for the real widget at render time so every
    // existing post is fixed without touching stored content.
    paragraph: (args) => {
      const text = collectNodeText(args.node).replace(/\s+/g, ' ').trim()
      if (isGoldRatePlaceholderText(text)) {
        return isDroppedPlaceholderLine(text) ? null : <GoldRateWidget className="col-start-2" />
      }
      if (isDroppedPlaceholderLine(text)) return null

      const fallback = defaultConverters.paragraph
      return typeof fallback === 'function' ? fallback(args) : null
    },
    table: (args) => {
      const text = collectNodeText(args.node).replace(/\s+/g, ' ').trim()
      if (isGoldRatePlaceholderText(text)) return <GoldRateWidget className="col-start-2" />

      const fallback = defaultConverters.table
      return typeof fallback === 'function' ? fallback(args) : null
    },
    blocks: {
      banner: ({ node }) => <BannerBlock className="col-start-2 mb-4" {...node.fields} />,
      mediaBlock: ({ node }) => (
        <MediaBlock
          className="col-start-1 col-span-3"
          imgClassName="m-0"
          {...node.fields}
          captionClassName="mx-auto max-w-[48rem]"
          enableGutter={false}
          disableInnerContainer={true}
        />
      ),
      code: ({ node }) => <CodeBlock className="col-start-2" {...node.fields} />,
      cta: ({ node }) => <CallToActionBlock {...node.fields} />,
      table: ({ node }) => <TableBlock className="col-start-2" {...node.fields} />,
      blogCta: ({ node }) => <BlogCtaBlock className="col-start-2" {...node.fields} />,
      goldRate: () => <GoldRateWidget className="col-start-2" />,
      faq: ({ node }) => <FAQInlineBlock {...node.fields} />,
    },
  })

type Props = {
  data: DefaultTypedEditorState
  demoteH1?: boolean
  enableGutter?: boolean
  enableProse?: boolean
} & React.HTMLAttributes<HTMLDivElement>

export default function RichText(props: Props) {
  const { className, demoteH1 = false, enableProse = true, enableGutter = true, ...rest } = props
  return (
    <ConvertRichText
      converters={createJSXConverters(demoteH1)}
      className={cn(
        'payload-richtext',
        {
          container: enableGutter,
          'max-w-none': !enableGutter,
          'mx-auto prose md:prose-md': enableProse,
        },
        className,
      )}
      {...rest}
    />
  )
}
