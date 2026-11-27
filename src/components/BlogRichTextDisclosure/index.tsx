'use client'

import { useLayoutEffect, useRef, type ReactNode } from 'react'
import Skeleton from 'react-loading-skeleton'
import 'react-loading-skeleton/dist/skeleton.css'

export function BlogRichTextDisclosure({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return

    const cleanups: Array<() => void> = []
    const sidebarSkeleton = document.querySelector<HTMLElement>('[data-blog-toc-skeleton]')
    let foundTableOfContents = false

    for (const rateTitle of Array.from(root.querySelectorAll<HTMLParagraphElement>('p'))) {
      if (rateTitle.textContent?.trim().toUpperCase() !== "TODAY'S GOLD RATE") continue

      const purity = rateTitle.nextElementSibling
      const firstRate = purity?.nextElementSibling
      const secondRate = firstRate?.nextElementSibling
      const unit = secondRate?.nextElementSibling
      if (
        !(purity instanceof HTMLParagraphElement) ||
        !(firstRate instanceof HTMLParagraphElement) ||
        !(secondRate instanceof HTMLParagraphElement) ||
        !(unit instanceof HTMLParagraphElement) ||
        !/^\d{2}K$/i.test(purity.textContent?.trim() || '') ||
        !firstRate.textContent?.includes('₹') ||
        !secondRate.textContent?.includes('₹')
      ) {
        continue
      }

      const card = document.createElement('section')
      const cardHeader = document.createElement('div')
      const rates = document.createElement('div')
      card.className = 'blog-gold-rate-card'
      card.setAttribute('aria-label', "Today's gold rate")
      cardHeader.className = 'blog-gold-rate-card__header'
      cardHeader.textContent = "Today's Gold Rate"
      rates.className = 'blog-gold-rate-card__rates'

      const rateValues = [
        { label: purity.textContent?.trim() || '24K', value: firstRate.textContent?.trim() || '' },
        { label: '22K', value: secondRate.textContent?.trim() || '' },
      ]
      for (const rate of rateValues) {
        const item = document.createElement('div')
        const label = document.createElement('span')
        const value = document.createElement('strong')
        const rateUnit = document.createElement('span')
        item.className = 'blog-gold-rate-card__item'
        label.className = 'blog-gold-rate-card__purity'
        value.className = 'blog-gold-rate-card__value'
        rateUnit.className = 'blog-gold-rate-card__unit'
        label.textContent = rate.label
        value.textContent = rate.value
        rateUnit.textContent = unit.textContent?.trim() || 'Per gram'
        item.append(label, value, rateUnit)
        rates.append(item)
      }

      card.append(cardHeader, rates)
      rateTitle.insertAdjacentElement('beforebegin', card)
      rateTitle.remove()
      purity.remove()
      firstRate.remove()
      secondRate.remove()
      unit.remove()
    }

    for (const heading of Array.from(root.querySelectorAll<HTMLElement>('h2, h3'))) {
      if (heading.textContent?.trim().toLowerCase() !== 'frequently asked questions') continue
      if (heading.nextElementSibling?.classList.contains('blog-faq-list')) continue

      const faqList = document.createElement('div')
      faqList.className = 'blog-faq-list'
      heading.insertAdjacentElement('afterend', faqList)

      let question = faqList.nextElementSibling
      while (question instanceof HTMLParagraphElement) {
        const answer = question.nextElementSibling
        const emphasizedQuestion = question.querySelector('strong, b')
        if (!(answer instanceof HTMLParagraphElement) || !emphasizedQuestion) break

        const faqItem = document.createElement('article')
        faqItem.className = 'blog-faq-item'
        const nextQuestion = answer.nextElementSibling
        faqItem.append(question, answer)
        faqList.append(faqItem)
        question = nextQuestion
      }

      if (!faqList.children.length) faqList.remove()
    }

    for (const heading of Array.from(root.querySelectorAll<HTMLHeadingElement>('h3'))) {
      const headingText = heading.textContent?.trim().toLowerCase() || ''
      if (!headingText.includes('live gold rate') || !headingText.includes('attica gold branch')) {
        continue
      }

      const possibleBadge = heading.previousElementSibling
      const description = heading.nextElementSibling
      if (!(description instanceof HTMLParagraphElement)) continue

      const actionParagraphs: HTMLParagraphElement[] = []
      let actionNode = description.nextElementSibling
      while (actionNode instanceof HTMLParagraphElement && actionParagraphs.length < 3) {
        if (!actionNode.querySelector('a')) break
        actionParagraphs.push(actionNode)
        actionNode = actionNode.nextElementSibling
      }
      if (!actionParagraphs.length) continue

      const card = document.createElement('section')
      const badge = document.createElement('span')
      const cardTitle = document.createElement('div')
      const cardDescription = document.createElement('p')
      const actions = document.createElement('div')
      card.className = 'blog-cta-card'
      badge.className = 'blog-cta-card__badge'
      cardTitle.className = 'blog-cta-card__title'
      cardTitle.setAttribute('role', 'heading')
      cardTitle.setAttribute('aria-level', '2')
      cardDescription.className = 'blog-cta-card__description'
      actions.className = 'blog-cta-card__actions'
      badge.textContent =
        possibleBadge instanceof HTMLParagraphElement &&
        possibleBadge.textContent?.trim().toLowerCase() === 'sell gold for cash'
          ? possibleBadge.textContent.trim()
          : 'Sell Gold for Cash'
      cardTitle.textContent = heading.textContent?.trim() || ''
      cardDescription.textContent = description.textContent?.trim() || ''

      for (const [index, paragraph] of actionParagraphs.entries()) {
        const link = paragraph.querySelector('a')
        if (!link) continue
        link.classList.add('blog-cta-card__action')
        if (index === 0) link.classList.add('blog-cta-card__action--primary')
        actions.append(link)
      }

      const insertionPoint =
        possibleBadge instanceof HTMLParagraphElement &&
        possibleBadge.textContent?.trim().toLowerCase() === 'sell gold for cash'
          ? possibleBadge
          : heading
      insertionPoint.insertAdjacentElement('beforebegin', card)
      card.append(badge, cardTitle, cardDescription, actions)
      if (insertionPoint === possibleBadge) possibleBadge.remove()
      heading.remove()
      description.remove()
      actionParagraphs.forEach((paragraph) => paragraph.remove())
    }

    for (const heading of Array.from(root.querySelectorAll<HTMLHeadingElement>('h2, h3'))) {
      if (heading.textContent?.trim().toLowerCase() !== 'get instant valuation') continue

      let blockNode = heading.nextElementSibling
      heading.remove()
      while (blockNode && !/^H[2-4]$/.test(blockNode.tagName)) {
        const nextNode = blockNode.nextElementSibling
        blockNode.remove()
        blockNode = nextNode
      }
    }

    const buildTocCard = (title: HTMLElement, toggle: HTMLElement, list: HTMLUListElement) => {
      foundTableOfContents = true

      const listId = `blog-table-of-contents-${cleanups.length + 1}`
      let card = title.closest<HTMLElement>('.blog-toc-card')
      if (!card) {
        card = document.createElement('section')
        card.className = 'blog-toc-card'
        card.setAttribute('aria-label', 'Table of contents')
        title.parentNode?.insertBefore(card, title)
        card.append(title, toggle, list)
      }

      title.classList.add('blog-toc-title')
      toggle.classList.add('blog-toc-toggle')
      list.classList.add('blog-toc-list')
      list.id = listId

      toggle.hidden = true
      toggle.setAttribute('aria-hidden', 'true')
      title.setAttribute('role', 'button')
      title.setAttribute('tabindex', '0')
      title.setAttribute('aria-controls', listId)

      const headings = Array.from(root.querySelectorAll<HTMLElement>('h2, h3, h4'))
      const usedIds = new Set<string>()
      const toSlug = (value: string) =>
        value
          .toLowerCase()
          .trim()
          .replace(/&/g, ' and ')
          .replace(/[^\p{L}\p{N}]+/gu, '-')
          .replace(/^-+|-+$/g, '')

      for (const heading of headings) {
        const baseId = heading.id || toSlug(heading.textContent || '') || 'article-section'
        let uniqueId = baseId
        let suffix = 2
        while (usedIds.has(uniqueId)) {
          uniqueId = `${baseId}-${suffix}`
          suffix += 1
        }
        heading.id = uniqueId
        usedIds.add(uniqueId)
      }

      for (const link of Array.from(list.querySelectorAll<HTMLAnchorElement>('a'))) {
        const href = link.getAttribute('href') || ''
        const rawFragment = href.includes('#') ? href.slice(href.lastIndexOf('#') + 1) : ''
        let fragment = rawFragment
        try {
          fragment = decodeURIComponent(rawFragment)
        } catch {
          // Keep malformed imported fragments usable through their plain value.
        }

        const fragmentSlug = toSlug(fragment)
        const linkSlug = toSlug(link.textContent || '')
        // An empty slug matches every heading that slugs to nothing, so a link
        // without a usable fragment has to be resolved by its text instead.
        const target =
          (fragmentSlug
            ? headings.find(
                (heading) =>
                  heading.id === fragment ||
                  toSlug(heading.id) === fragmentSlug ||
                  toSlug(heading.textContent || '') === fragmentSlug,
              )
            : undefined) ||
          (linkSlug
            ? headings.find((heading) => toSlug(heading.textContent || '') === linkSlug)
            : undefined)

        if (!target) {
          link.closest('li')?.remove()
          continue
        }

        link.setAttribute('href', `#${target.id}`)
        const scrollToSection = (event: MouseEvent) => {
          event.preventDefault()
          window.history.pushState(null, '', `#${target.id}`)
          target.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
        link.addEventListener('click', scrollToSection)
        cleanups.push(() => link.removeEventListener('click', scrollToSection))
      }

      if (!title.querySelector('.blog-toc-chevron')) {
        const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
        icon.classList.add('blog-toc-chevron')
        icon.setAttribute('aria-hidden', 'true')
        icon.setAttribute('fill', 'none')
        icon.setAttribute('stroke', 'currentColor')
        icon.setAttribute('stroke-linecap', 'round')
        icon.setAttribute('stroke-linejoin', 'round')
        icon.setAttribute('stroke-width', '2')
        icon.setAttribute('viewBox', '0 0 24 24')
        path.setAttribute('d', 'm6 9 6 6 6-6')
        icon.append(path)
        title.append(icon)
      }

      const setExpanded = (expanded: boolean) => {
        title.setAttribute('aria-expanded', String(expanded))
        list.hidden = !expanded
      }

      const activate = () => setExpanded(title.getAttribute('aria-expanded') !== 'true')
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        activate()
      }

      setExpanded(!window.matchMedia('(max-width: 767px)').matches)
      title.addEventListener('click', activate)
      title.addEventListener('keydown', onKeyDown)
      cleanups.push(() => {
        title.removeEventListener('click', activate)
        title.removeEventListener('keydown', onKeyDown)
      })

      const sidebar = document.querySelector<HTMLElement>('[data-blog-toc-sidebar]')
      const originalParent = card.parentNode
      const originalNextSibling = card.nextSibling
      const desktopQuery = window.matchMedia('(min-width: 1280px)')
      const mobileQuery = window.matchMedia('(max-width: 767px)')
      const updatePlacement = () => {
        if (desktopQuery.matches && sidebar) {
          const backLink = sidebar.querySelector('[data-blog-back-link]')
          sidebar.insertBefore(card, backLink)
          card.classList.add('blog-toc-card--sidebar')
          if (sidebarSkeleton) sidebarSkeleton.hidden = true
          title.removeAttribute('role')
          title.removeAttribute('tabindex')
          title.removeAttribute('aria-controls')
          title.removeAttribute('aria-expanded')
          list.hidden = false
          return
        }

        if (originalParent) originalParent.insertBefore(card, originalNextSibling)
        card.classList.remove('blog-toc-card--sidebar')
        title.setAttribute('role', 'button')
        title.setAttribute('tabindex', '0')
        title.setAttribute('aria-controls', listId)
        setExpanded(!mobileQuery.matches)
      }

      updatePlacement()
      desktopQuery.addEventListener('change', updatePlacement)
      cleanups.push(() => {
        desktopQuery.removeEventListener('change', updatePlacement)
        if (originalParent) originalParent.insertBefore(card, originalNextSibling)
        card.classList.remove('blog-toc-card--sidebar')
        if (sidebarSkeleton) sidebarSkeleton.hidden = false
      })
    }

    const relevantHeadingText = (heading: Element) => {
      const text = heading.textContent?.replace(/\u200c/g, '').trim().toLowerCase() || ''
      if (!text || text === 'get instant valuation') return ''
      if (text.includes('live gold rate') && text.includes('attica gold branch')) return ''
      return text
    }

    const paragraphs = Array.from(root.querySelectorAll<HTMLParagraphElement>('p'))

    for (const title of paragraphs) {
      const paragraphText = title.textContent?.replace(/\u00a0/g, ' ').trim() || ''
      if (!paragraphText && !title.querySelector('img, video, audio, iframe')) {
        title.hidden = true
        continue
      }

      if (title.textContent?.trim().toLowerCase() !== 'table of contents') continue

      const toggle = title.nextElementSibling
      if (!(toggle instanceof HTMLParagraphElement)) continue

      // Imported posts carry their own list of links, but some arrive with it
      // empty or missing entirely. The article headings are the same source
      // that list was built from, so rebuild it from them when it is unusable.
      const importedList = toggle.nextElementSibling
      let list: HTMLUListElement
      if (importedList instanceof HTMLUListElement && importedList.querySelector('a')) {
        list = importedList
      } else {
        const sourceHeadings = Array.from(root.querySelectorAll<HTMLElement>('h2, h3')).filter(
          (heading) => Boolean(relevantHeadingText(heading)),
        )
        if (!sourceHeadings.length) continue

        list = document.createElement('ul')
        for (const heading of sourceHeadings) {
          const item = document.createElement('li')
          const link = document.createElement('a')
          link.textContent = heading.textContent?.trim() || ''
          link.setAttribute('href', '#')
          item.append(link)
          list.append(item)
        }
        if (importedList instanceof HTMLUListElement) importedList.remove()
        toggle.insertAdjacentElement('afterend', list)
      }

      buildTocCard(title, toggle, list)
    }

    // Dashboard-published posts don't carry the agency template's "Table of
    // Contents" marker paragraph, so build the sidebar TOC directly from the
    // article's own headings when the marker was never found.
    if (!foundTableOfContents) {
      const sourceHeadings = Array.from(root.querySelectorAll<HTMLElement>('h2, h3')).filter(
        (heading) => Boolean(relevantHeadingText(heading)),
      )

      if (sourceHeadings.length >= 3) {
        const title = document.createElement('p')
        const toggle = document.createElement('p')
        const list = document.createElement('ul')
        title.textContent = 'Table of Contents'
        toggle.textContent = 'Table of Contents'

        for (const heading of sourceHeadings) {
          const item = document.createElement('li')
          const link = document.createElement('a')
          link.textContent = heading.textContent?.trim() || ''
          link.setAttribute('href', '#')
          item.append(link)
          list.append(item)
        }

        const firstHeading = sourceHeadings[0]
        firstHeading?.insertAdjacentElement('beforebegin', title)
        title.insertAdjacentElement('afterend', toggle)
        toggle.insertAdjacentElement('afterend', list)

        buildTocCard(title, toggle, list)
      }
    }

    if (!foundTableOfContents && sidebarSkeleton) sidebarSkeleton.hidden = true
    root.classList.add('blog-toc-ready')

    return () => {
      root.classList.remove('blog-toc-ready')
      cleanups.forEach((cleanup) => cleanup())
    }
  }, [])

  return (
    <div className="blog-richtext-disclosure" ref={rootRef}>
      <div aria-hidden="true" className="blog-article-skeleton">
        <h2>
          <Skeleton width="68%" />
        </h2>
        <p>
          <Skeleton count={3.6} />
        </p>

        <div className="blog-article-skeleton__media">
          <Skeleton borderRadius={8} height="100%" />
        </div>

        <h2>
          <Skeleton width="42%" />
        </h2>
        <p>
          <Skeleton count={2.75} />
        </p>

        <h3>
          <Skeleton width="35%" />
        </h3>
        <div className="blog-article-skeleton__table">
          <Skeleton borderRadius={6} count={5} height={30} />
        </div>

        <h2>
          <Skeleton width="55%" />
        </h2>
        <p>
          <Skeleton count={4.4} />
        </p>
      </div>
      {children}
    </div>
  )
}
