'use client'

const SHADOW_COLOR = "#ebe9e9"
const ROBOT_COLOR = "#3581b8"
const ROBOT_ACCENT = "#fcb07e"


import { useState, useRef, useEffect } from 'react'
import { Frame, KinematicRenderer } from 'kinematics-ts'

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rendererRef = useRef<KinematicRenderer | null>(null)
  const robotFramesRef = useRef<Frame[]>([])
  
  // Load initial values from localStorage or use defaults
  const getStoredValue = (key: string, defaultValue: number) => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(key)
      return stored ? Number(stored) : defaultValue
    }
    return defaultValue
  }
  
  const [joint1, setJoint1] = useState(() => getStoredValue('joint1', 50))
  const [joint2, setJoint2] = useState(() => getStoredValue('joint2', 50))
  const [joint3, setJoint3] = useState(() => getStoredValue('joint3', 50))
  const [joint4, setJoint4] = useState(() => getStoredValue('joint4', 50))
  const [joint5, setJoint5] = useState(() => getStoredValue('joint5', 50))
  const [joint6, setJoint6] = useState(() => getStoredValue('joint6', 50))
  const [joint7, setJoint7] = useState(() => getStoredValue('joint7', 50))

  // Save to localStorage whenever values change
  useEffect(() => { localStorage.setItem('joint1', joint1.toString()) }, [joint1])
  useEffect(() => { localStorage.setItem('joint2', joint2.toString()) }, [joint2])
  useEffect(() => { localStorage.setItem('joint3', joint3.toString()) }, [joint3])
  useEffect(() => { localStorage.setItem('joint4', joint4.toString()) }, [joint4])
  useEffect(() => { localStorage.setItem('joint5', joint5.toString()) }, [joint5])
  useEffect(() => { localStorage.setItem('joint6', joint6.toString()) }, [joint6])
  useEffect(() => { localStorage.setItem('joint7', joint7.toString()) }, [joint7])

  useEffect(() => {
    if (!canvasRef.current) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Initialize renderer
    const renderer = new KinematicRenderer(1)
    rendererRef.current = renderer

    // Create robot arm frames
    const baseFrame = renderer.frame()
    baseFrame.translation = { x: 0, y: 0, z: 0 }

    // Joint 1 - Base rotation (Z-axis)
    const joint1Frame = baseFrame.rotate_about_z(0, 'joint1', true)
    joint1Frame.translation = { x: 0, y: 0, z: 0.1 }

    // Joint 2 - Shoulder pitch (Y-axis)  
    const joint2Frame = joint1Frame.static_translate(0, 0, 0.06).rotate_about_y(0, 'joint2', true)

    // Joint 3 - Elbow pitch (Y-axis)
    const joint3Frame = joint2Frame.static_translate(0, 0, 0.4).rotate_about_y(0, 'joint3', true)

    // Joint 4 - Wrist roll (X-axis)
    const joint4Frame = joint3Frame.static_translate(0, 0, 0.3).rotate_about_z(0, 'joint4', true)

    // Joint 5 - Wrist pitch (Y-axis)
    const joint5Frame = joint4Frame.static_translate(0, 0, 0.2).rotate_about_y(0, 'joint5', true)

    // Joint 6 - Wrist yaw (Z-axis)
    const joint6Frame = joint5Frame.static_translate(0, 0, 0.15).rotate_about_z(0, 'joint6', true)

    // Joint 7 - End effector roll (X-axis)
    const joint7Frame = joint6Frame.static_translate(0, 0, 0.1).rotate_about_x(0, 'joint7', true)

    robotFramesRef.current = [joint1Frame, joint2Frame, joint3Frame, joint4Frame, joint5Frame, joint6Frame, joint7Frame]

    // Helper function to create robot links with joint circles
    const createRobotLink = (frame: Frame, nextJointFrame: Frame, length: number, radius: number, color: string, rotationAxis: 'x' | 'y' | 'z') => {
      // Main body segment
      const segment = renderer.bodySegment(
        { position: { x: 0, y: 0, z: 0 }, radius, use_for_sort: true},
        { position: { x: 0, y: 0, z: length }, radius },
        frame,
        color,
        0
      )
      
      // Create frame at the end of the link
      const endFrame = frame.static_translate(0, 0, length)
      
      // Create oriented frame where z-axis points along rotation axis
      let circleFrame: Frame
      if (rotationAxis === 'x') {
        // Rotate frame so z points along x
        circleFrame = endFrame.rotate_about_y(-Math.PI/2)
      } else if (rotationAxis === 'y') {
        // Rotate frame so z points along y
        circleFrame = endFrame.rotate_about_x(Math.PI/2)
      } else {
        // Z-axis rotation - z already points along z
        return segment; // No need to create circles for z-axis rotation
      }
      
      // Position circles along the z-axis of the oriented frame
      renderer.circle({ x: 0, y: 0, z: -radius * 0.8 }, radius * 0.8, circleFrame, ROBOT_ACCENT, 0)
      renderer.circle({ x: 0, y: 0, z: radius * 0.8 }, radius * 0.8, circleFrame, ROBOT_ACCENT, 0)
      
      return segment
    }

    // Create robot arm geometry
    // Base
    renderer.circle({ x: 0, y: 0, z: 0 }, 0.15, baseFrame, ROBOT_COLOR, 0)

    // Link 1 (base to joint 2) - shoulder, shortened to 1/5 of original
    createRobotLink(joint1Frame, joint2Frame, 0.06, 0.08, ROBOT_COLOR, 'y')

    // Link 2 (joint 2 to joint 3)
    createRobotLink(joint2Frame, joint3Frame, 0.4, 0.06, ROBOT_COLOR, 'y')

    // Link 3 (joint 3 to joint 4)
    createRobotLink(joint3Frame, joint4Frame, 0.3, 0.05, ROBOT_COLOR, 'z')

    // Link 4 (joint 4 to joint 5)
    createRobotLink(joint4Frame, joint5Frame, 0.2, 0.04, ROBOT_COLOR, 'y')

    // Link 5 (joint 5 to joint 6)
    createRobotLink(joint5Frame, joint6Frame, 0.15, 0.035, ROBOT_COLOR, 'z')

    // Link 6 (joint 6 to joint 7)
    createRobotLink(joint6Frame, joint7Frame, 0.1, 0.03, ROBOT_COLOR, 'x')

    // Tool (end effector) - thin orange segment
    renderer.bodySegment(
      { position: { x: 0, y: 0, z: 0.03 }, radius: 0.015},
      { position: { x: 0, y: 0, z: 0.15 }, radius: 0.015, use_for_sort: true},
      joint7Frame,
      ROBOT_ACCENT,
      0
    )

    // Initial render
    render()
  }, [])

  const render = () => {
    if (!canvasRef.current || !rendererRef.current) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Clear canvas
    ctx.fillStyle = '#f5f5f5'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Update joint angles 
    const jointData = {
      joint1: (joint1 - 50) * Math.PI / 50,
      joint2: (joint2 - 50) * Math.PI / 50,
      joint3: (joint3 - 50) * Math.PI / 50,
      joint4: (joint4 - 50) * Math.PI / 50,
      joint5: (joint5 - 50) * Math.PI / 50,
      joint6: (joint6 - 50) * Math.PI / 50,
      joint7: (joint7 - 50) * Math.PI / 50
    }

    rendererRef.current.update(0, jointData)
    rendererRef.current.calculate()

    // Create shadow renderer
    const shadowRenderer = new KinematicRenderer(1)
    const shadowBaseFrame = shadowRenderer.frame()

    // Create shadows for all components with world coordinates
    for (const component of rendererRef.current.components[0]) {
      if (component.worldPoints && component.worldPoints.length >= 2) {
        // Create shadow segment with world coordinates projected to ground and doubled Y
        shadowRenderer.bodySegment(
          { 
            position: { x: component.worldPoints[0].x * 2, y: component.worldPoints[0].y, z: 0 }, 
            radius: component.first_point?.radius || component.radius || 0.02
          },
          { 
            position: { x: component.worldPoints[1].x * 2, y: component.worldPoints[1].y, z: 0 }, 
            radius: component.second_point?.radius || component.radius || 0.02
          },
          shadowBaseFrame,
          SHADOW_COLOR,
          0
        )
      }
    }

    // Render shadows first (with Y scaling of 0.5)
    ctx.save() // robot
    ctx.translate(canvas.width / 2, canvas.height * 3 / 4)
    ctx.scale(20, 20) // Y scale is half to compress shadows
    shadowRenderer.calculate()
    ctx.save() // shadow
    ctx.scale(1, 0.5)
    shadowRenderer.draw(ctx)
    ctx.restore() // shadow
    rendererRef.current.draw(ctx)
    ctx.restore() // robot
  }

  useEffect(() => {
    render()
  }, [joint1, joint2, joint3, joint4, joint5, joint6, joint7])

  return (
    <div className="main-layout">
      <h1>7-DOF Robot Arm</h1>
      
      <div className="content-layout">
        <div className="canvas-section">
          <canvas
            ref={canvasRef}
            width={400}
            height={400}
            className="demo-canvas"
          />
        </div>
        
        <div className="controls-section">
          <form className="controls-form">
            <div className="input-group">
              <label>Joint 1 (Base)</label>
              <input
                type="range"
                min="0"
                max="100"
                value={joint1}
                onChange={(e) => setJoint1(Number(e.target.value))}
              />
              <span>{((joint1 - 50) * 180 / 50).toFixed(0)}°</span>
            </div>
            
            <div className="input-group">
              <label>Joint 2 (Shoulder)</label>
              <input
                type="range"
                min="0"
                max="100"
                value={joint2}
                onChange={(e) => setJoint2(Number(e.target.value))}
              />
              <span>{((joint2 - 50) * 180 / 50).toFixed(0)}°</span>
            </div>
            
            <div className="input-group">
              <label>Joint 3 (Elbow)</label>
              <input
                type="range"
                min="0"
                max="100"
                value={joint3}
                onChange={(e) => setJoint3(Number(e.target.value))}
              />
              <span>{((joint3 - 50) * 180 / 50).toFixed(0)}°</span>
            </div>

            <div className="input-group">
              <label>Joint 4 (Wrist Roll)</label>
              <input
                type="range"
                min="0"
                max="100"
                value={joint4}
                onChange={(e) => setJoint4(Number(e.target.value))}
              />
              <span>{((joint4 - 50) * 180 / 50).toFixed(0)}°</span>
            </div>

            <div className="input-group">
              <label>Joint 5 (Wrist Pitch)</label>
              <input
                type="range"
                min="0"
                max="100"
                value={joint5}
                onChange={(e) => setJoint5(Number(e.target.value))}
              />
              <span>{((joint5 - 50) * 180 / 50).toFixed(0)}°</span>
            </div>

            <div className="input-group">
              <label>Joint 6 (Wrist Yaw)</label>
              <input
                type="range"
                min="0"
                max="100"
                value={joint6}
                onChange={(e) => setJoint6(Number(e.target.value))}
              />
              <span>{((joint6 - 50) * 180 / 50).toFixed(0)}°</span>
            </div>

            <div className="input-group">
              <label>Joint 7 (Tool)</label>
              <input
                type="range"
                min="0"
                max="100"
                value={joint7}
                onChange={(e) => setJoint7(Number(e.target.value))}
              />
              <span>{((joint7 - 50) * 180 / 50).toFixed(0)}°</span>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}