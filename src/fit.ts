import { useLayoutEffect, type RefObject } from 'react'

/** [the space, what has to fit in it]: the question, the answers and their Turkish */
const PAIRS: [string, string][] = [
  ['.quiz', '.quiz-side'],
  ['.talk', '.talk-side'],
  ['.dice-body', '.dice-side'],
  ['.final-q', '.final-qa, .final-talk'],
]
const MIN = 0.5

function fitAll(root: HTMLElement) {
  for (const [boxSel, contentSel] of PAIRS)
    root.querySelectorAll<HTMLElement>(boxSel).forEach((box) => {
      const content = box.querySelector<HTMLElement>(contentSel)
      if (!content) return
      const tooBig = () => Math.max(box.scrollHeight, content.offsetHeight) > box.clientHeight + 1
      let k = 1
      box.style.setProperty('--fit', '1')
      while (k > MIN && tooBig()) {
        k = Math.round((k - 0.04) * 100) / 100
        box.style.setProperty('--fit', String(k))
      }
    })
}

/**
 * Long questions and answers never get cut off or need scrolling: when they are taller than their
 * space, the writing and the gaps get a little smaller (--fit, see week.css) until everything fits.
 * Measured again when the content changes (Turkish opens, the answer is shown) and on a resize.
 */
export function useFit(ref: RefObject<HTMLElement>) {
  useLayoutEffect(() => {
    const root = ref.current
    if (!root) return
    const run = () => fitAll(root)
    run()
    const mo = new MutationObserver(run)
    mo.observe(root, { childList: true, subtree: true, characterData: true })
    const ro = new ResizeObserver(run)
    ro.observe(root)
    root.addEventListener('load', run, true) // a picture that arrives later can push the writing down
    document.fonts?.ready.then(run)
    return () => (mo.disconnect(), ro.disconnect(), root.removeEventListener('load', run, true))
  }, [ref])
}
