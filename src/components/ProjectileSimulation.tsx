'use client'

import { useState, useEffect, useRef } from 'react'
import { Kinematics, Vector2D } from 'kinematics-ts'

export default function ProjectileSimulation() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [initialVelocity, setInitialVelocity] = useState<Vector2D>({ x: 50, y: 40 })
  const [initialPosition, setInitialPosition] = useState<Vector2D>({ x: 50, y: 300 })
  const [isSimulating, setIsSimulating] = useState(false)
  const [gravity, setGravity] = useState(9.81)

  const startSimulation = () => {
    if (!canvasRef.current) return
    
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    setIsSimulating(true)
    
    const scale = 5
    let time = 0
    const dt = 0.02
    const trail: Vector2D[] = []

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      
      const state = Kinematics.projectileMotion(
        initialPosition,
        initialVelocity,
        gravity,
        time
      )
      
      trail.push({ x: state.position.x, y: state.position.y })
      if (trail.length > 100) trail.shift()
      
      ctx.strokeStyle = '#007bff'
      ctx.lineWidth = 2
      ctx.beginPath()
      trail.forEach((point, i) => {
        const x = point.x * scale
        const y = canvas.height - point.y * scale
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.stroke()
      
      const currentX = state.position.x * scale
      const currentY = canvas.height - state.position.y * scale
      
      ctx.fillStyle = '#ff4444'
      ctx.beginPath()
      ctx.arc(currentX, currentY, 8, 0, 2 * Math.PI)
      ctx.fill()
      
      ctx.fillStyle = '#333'
      ctx.font = '14px system-ui'
      ctx.fillText(`Time: ${time.toFixed(1)}s`, 10, 20)
      ctx.fillText(`Position: (${state.position.x.toFixed(1)}, ${state.position.y.toFixed(1)})`, 10, 40)
      ctx.fillText(`Velocity: (${state.velocity.x.toFixed(1)}, ${state.velocity.y.toFixed(1)})`, 10, 60)
      
      time += dt
      
      if (state.position.y > 0 && currentY < canvas.height) {
        requestAnimationFrame(animate)
      } else {
        setIsSimulating(false)
      }
    }
    
    time = 0
    trail.length = 0
    animate()
  }

  const resetSimulation = () => {
    if (!canvasRef.current) return
    const ctx = canvasRef.current.getContext('2d')
    if (ctx) {
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)
    }
    setIsSimulating(false)
  }

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
        <div className="input-group">
          <label>Initial Velocity X</label>
          <input
            type="number"
            value={initialVelocity.x}
            onChange={(e) => setInitialVelocity({ ...initialVelocity, x: Number(e.target.value) })}
            disabled={isSimulating}
          />
        </div>
        <div className="input-group">
          <label>Initial Velocity Y</label>
          <input
            type="number"
            value={initialVelocity.y}
            onChange={(e) => setInitialVelocity({ ...initialVelocity, y: Number(e.target.value) })}
            disabled={isSimulating}
          />
        </div>
        <div className="input-group">
          <label>Gravity</label>
          <input
            type="number"
            step="0.1"
            value={gravity}
            onChange={(e) => setGravity(Number(e.target.value))}
            disabled={isSimulating}
          />
        </div>
      </div>
      
      <div style={{ marginBottom: '1rem' }}>
        <button 
          className="button" 
          onClick={startSimulation} 
          disabled={isSimulating}
          style={{ marginRight: '1rem' }}
        >
          {isSimulating ? 'Simulating...' : 'Start Simulation'}
        </button>
        <button className="button" onClick={resetSimulation}>
          Reset
        </button>
      </div>
      
      <div className="canvas-container">
        <canvas
          ref={canvasRef}
          width={800}
          height={400}
          style={{ display: 'block', width: '100%', maxWidth: '800px' }}
        />
      </div>
    </div>
  )
}