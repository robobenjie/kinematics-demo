'use client'

import { useState } from 'react'
import { Kinematics, Vector2D } from 'kinematics-ts'
import ProjectileSimulation from '@/components/ProjectileSimulation'

export default function Home() {
  const [position, setPosition] = useState<Vector2D>({ x: 0, y: 0 })
  const [velocity, setVelocity] = useState<Vector2D>({ x: 10, y: 5 })
  const [acceleration, setAcceleration] = useState<Vector2D>({ x: 0, y: -9.81 })
  const [time, setTime] = useState(2)
  const [result, setResult] = useState<Vector2D | null>(null)

  const calculatePosition = () => {
    const newPosition = Kinematics.calculatePosition(position, velocity, acceleration, time)
    setResult(newPosition)
  }

  return (
    <div className="container">
      <h1 style={{ marginBottom: '2rem', textAlign: 'center' }}>Kinematics Demo</h1>
      
      <div className="card">
        <h2 style={{ marginBottom: '1.5rem' }}>Position Calculator</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
          <div>
            <div className="input-group">
              <label>Initial Position X</label>
              <input
                type="number"
                value={position.x}
                onChange={(e) => setPosition({ ...position, x: Number(e.target.value) })}
              />
            </div>
            <div className="input-group">
              <label>Initial Position Y</label>
              <input
                type="number"
                value={position.y}
                onChange={(e) => setPosition({ ...position, y: Number(e.target.value) })}
              />
            </div>
          </div>
          
          <div>
            <div className="input-group">
              <label>Velocity X</label>
              <input
                type="number"
                value={velocity.x}
                onChange={(e) => setVelocity({ ...velocity, x: Number(e.target.value) })}
              />
            </div>
            <div className="input-group">
              <label>Velocity Y</label>
              <input
                type="number"
                value={velocity.y}
                onChange={(e) => setVelocity({ ...velocity, y: Number(e.target.value) })}
              />
            </div>
          </div>
          
          <div>
            <div className="input-group">
              <label>Acceleration X</label>
              <input
                type="number"
                step="0.01"
                value={acceleration.x}
                onChange={(e) => setAcceleration({ ...acceleration, x: Number(e.target.value) })}
              />
            </div>
            <div className="input-group">
              <label>Acceleration Y</label>
              <input
                type="number"
                step="0.01"
                value={acceleration.y}
                onChange={(e) => setAcceleration({ ...acceleration, y: Number(e.target.value) })}
              />
            </div>
          </div>
          
          <div>
            <div className="input-group">
              <label>Time (seconds)</label>
              <input
                type="number"
                step="0.1"
                value={time}
                onChange={(e) => setTime(Number(e.target.value))}
              />
            </div>
            <button className="button" onClick={calculatePosition}>
              Calculate Position
            </button>
          </div>
        </div>
        
        {result && (
          <div className="result">
            <h3>Result:</h3>
            <p>Position: ({result.x.toFixed(2)}, {result.y.toFixed(2)})</p>
          </div>
        )}
      </div>

      <div className="card">
        <h2 style={{ marginBottom: '1.5rem' }}>Projectile Motion Simulation</h2>
        <ProjectileSimulation />
      </div>
    </div>
  )
}