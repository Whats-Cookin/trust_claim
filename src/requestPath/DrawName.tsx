import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'

// The pad's own units; the server draws the same path (trust_claim_backend src/lib/media.ts).
const WIDTH = 600
const HEIGHT = 200

type Point = [number, number]
const at = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`
/** One stroke, rounded through the middles of its points. */
const strokePath = (points: Point[]): string => {
  const [first, ...rest] = points
  if (!rest.length) return `M${at(first)}L${at([first[0] + 0.1, first[1]])}`
  let path = `M${at(first)}`
  points.slice(1, -1).forEach((point, i) => {
    const next = points[i + 2]
    path += `Q${at(point)} ${at([(point[0] + next[0]) / 2, (point[1] + next[1]) / 2])}`
  })
  return `${path}L${at(points[points.length - 1])}`
}

/** A line to write on with a finger or a mouse. */
const DrawName = ({ busy, onDone }: { busy: boolean; onDone: (path: string) => void }) => {
  const [strokes, setStrokes] = useState<Point[][]>([])
  const drawing = useRef(false)
  const path = strokes.map(strokePath).join('')

  const spot = (event: PointerEvent<SVGSVGElement>): Point => {
    const pad = event.currentTarget.getBoundingClientRect()
    const within = (v: number, max: number) => Math.min(max, Math.max(0, v))
    return [
      within(((event.clientX - pad.left) / pad.width) * WIDTH, WIDTH),
      within(((event.clientY - pad.top) / pad.height) * HEIGHT, HEIGHT)
    ]
  }
  const stop = () => {
    drawing.current = false
  }
  return (
    <div className='draw'>
      <svg
        className='pad'
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role='img'
        aria-label='Write your name here with a finger or a mouse'
        onPointerDown={event => {
          event.preventDefault()
          event.currentTarget.setPointerCapture(event.pointerId)
          drawing.current = true
          const start = spot(event)
          setStrokes(all => [...all, [start]])
        }}
        onPointerMove={event => {
          if (!drawing.current) return
          const point = spot(event)
          setStrokes(all => [...all.slice(0, -1), [...all[all.length - 1], point]])
        }}
        onPointerUp={stop}
        onPointerCancel={stop}
      >
        <line x1='24' x2={WIDTH - 24} y1='158' y2='158' />
        <path d={path} />
      </svg>
      <div className='draw-end'>
        <button type='button' className='button' disabled={busy || !strokes.length} onClick={() => onDone(path)}>
          Add
        </button>
        {strokes.length > 0 && (
          <button type='button' className='as-link' onClick={() => setStrokes([])}>
            Clear
          </button>
        )}
      </div>
    </div>
  )
}

export default DrawName
