import { useEffect, useRef, useState } from 'react'
import { atriumInput } from '../../state/atrium'

/** Virtual joystick (bottom-left) for touch screens. Looking is a drag on the view. */
export function Joystick() {
  const base = useRef<HTMLDivElement>(null)
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const active = useRef<number | null>(null)
  const R = 46
  const update = (e: React.PointerEvent) => {
    const b = base.current!.getBoundingClientRect()
    let x = e.clientX - (b.left + b.width / 2)
    let y = e.clientY - (b.top + b.height / 2)
    const l = Math.hypot(x, y)
    if (l > R) {
      x *= R / l
      y *= R / l
    }
    setKnob({ x, y })
    atriumInput.joyX = x / R
    atriumInput.joyY = y / R
  }
  const end = () => {
    active.current = null
    setKnob({ x: 0, y: 0 })
    atriumInput.joyX = 0
    atriumInput.joyY = 0
  }
  useEffect(() => end, [])
  return (
    <div
      ref={base}
      className="at-joystick"
      aria-hidden="true"
      onPointerDown={(e) => {
        active.current = e.pointerId
        e.currentTarget.setPointerCapture(e.pointerId)
        update(e)
      }}
      onPointerMove={(e) => active.current === e.pointerId && update(e)}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <span className="at-joy-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  )
}
