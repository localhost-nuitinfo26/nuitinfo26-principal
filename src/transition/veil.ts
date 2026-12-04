import gsap from 'gsap'

/**
 * The full-screen veil used between worlds. It is never plain black inside the
 * museum: it takes a radiant tint (portal light, or a gate's colour).
 */
let el: HTMLElement | null = null

export const veil = {
  attach(node: HTMLElement | null) {
    el = node
  },
  get element() {
    return el
  },
  /** Fade to `opacity`; `tint` sets the radiant colour (omit to keep the current one). */
  to(opacity: number, duration: number, tint?: string): Promise<void> {
    if (!el) return Promise.resolve()
    if (tint) {
      el.classList.add('is-radiant')
      el.style.setProperty('--veil-tint', tint)
    }
    return new Promise((resolve) => {
      gsap.to(el, { opacity, duration, ease: opacity > 0 ? 'power2.in' : 'power2.out', overwrite: true, onComplete: () => resolve() })
    })
  },
  /** Show the "crossing" note (after a short delay, via CSS) while work happens behind the veil. */
  waiting(on: boolean) {
    el?.classList.toggle('is-waiting', on)
  },
  /** Replace the veil's caption (null restores the default "crossing" text). */
  note(text: string | null) {
    const n = el?.querySelector<HTMLElement>('.veil-note')
    if (!n) return
    if (n.dataset.default === undefined) n.dataset.default = n.textContent ?? ''
    n.textContent = text ?? n.dataset.default
  },
  plain() {
    el?.classList.remove('is-radiant')
  },
}
