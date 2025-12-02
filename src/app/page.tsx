'use client'

const SHADOW_COLOR = "#ebe9e9"
const ROBOT_COLOR = "#3581b8"
const ROBOT_ACCENT = "#fcb07e"
const BACKGROUND = "#F3F8F2"
const WORKSPACE_BOUNDS = 1.0 // ±1m workspace


import { useState, useRef, useEffect, useCallback } from 'react'
import { Frame, KinematicRenderer } from 'kinematics-ts'
import { ExactOrientationGoal } from 'kinematics-ts/dist/goals'

// Dynamically import IK modules only on client side
let KinematicChain: any = null
let KinematicsSolver: any = null
let Goal: any = null
let PointGoal: any = null
let onSphereGoal: any = null
let inSphereGoal: any = null
let anyOrientationGoal: any = null

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rendererRef = useRef<KinematicRenderer | null>(null)
  const robotFramesRef = useRef<Frame[]>([])
  const targetFrameRef = useRef<Frame | null>(null)
  const kinematicChainRef = useRef<any | null>(null)
  const [isClient, setIsClient] = useState(false)
  const [ikReady, setIkReady] = useState(false)
  const [autoStep, setAutoStep] = useState(false)
  const autoStepIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [, forceUpdate] = useState({})
  const currentJointsRef = useRef([50, 50, 50, 50, 50, 50, 50])
  const rotationIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const [isRotating, setIsRotating] = useState<{ axis: 'roll' | 'pitch' | 'yaw', direction: number } | null>(null)
  const [wrapAroundJoints, setWrapAroundJoints] = useState(true)
  
  // Initialize with default values to avoid hydration mismatch
  const [joint1, setJoint1] = useState(50)
  const [joint2, setJoint2] = useState(50)
  const [joint3, setJoint3] = useState(50)
  const [joint4, setJoint4] = useState(50)
  const [joint5, setJoint5] = useState(50)
  const [joint6, setJoint6] = useState(50)
  const [joint7, setJoint7] = useState(50)

  // Refs to track current joint values for rendering
  const jointValuesRef = useRef({ joint1: 50, joint2: 50, joint3: 50, joint4: 50, joint5: 50, joint6: 50, joint7: 50 })

  // Function to set up kinematic chain when both IK and robot frames are ready
  const setupKinematicChain = () => {
    if (KinematicChain && robotFramesRef.current && robotFramesRef.current.length === 7 && !kinematicChainRef.current) {
      const toolEndFrame = robotFramesRef.current[6].static_translate(0, 0, 0.15)
      kinematicChainRef.current = new KinematicChain(toolEndFrame)
    }
  }

  const resetTargetToDefault = useCallback(() => {
    if (!targetFrameRef.current) return
    
    // Reset to origin with identity rotation
    targetFrameRef.current.translation = { x: 0, y: 0, z: 0 }
    targetFrameRef.current.rotationMatrix = [
      [1, 0, 0],
      [0, 1, 0], 
      [0, 0, 1]
    ]
    
    // Save to localStorage
    if (isClient) {
      const targetData = {
        translation: targetFrameRef.current.translation,
        rotationMatrix: targetFrameRef.current.rotationMatrix
      }
      localStorage.setItem('targetFrame', JSON.stringify(targetData))
    }
    
    forceUpdate({})
  }, [isClient, forceUpdate])

  // Load values from localStorage after hydration
  useEffect(() => {
    setIsClient(true)
    
    const getStoredValue = (key: string, defaultValue: number) => {
      const stored = localStorage.getItem(key)
      return stored ? Number(stored) : defaultValue
    }
    
    setJoint1(getStoredValue('joint1', 50))
    setJoint2(getStoredValue('joint2', 50))
    setJoint3(getStoredValue('joint3', 50))
    setJoint4(getStoredValue('joint4', 50))
    setJoint5(getStoredValue('joint5', 50))
    setJoint6(getStoredValue('joint6', 50))
    setJoint7(getStoredValue('joint7', 50))
    
    // Try to load IK modules dynamically with new webpack config
    const loadIK = async () => {
      try {
        const frameModule = await import('kinematics-ts/dist/frame')
        const ikModule = await import('kinematics-ts/dist/ik')
        const goalsModule = await import('kinematics-ts/dist/goals')
        KinematicChain = frameModule.KinematicChain
        KinematicsSolver = ikModule.KinematicsSolver
        Goal = goalsModule.Goal
        PointGoal = goalsModule.PointGoal
        onSphereGoal = goalsModule.onSphereGoal
        inSphereGoal = goalsModule.inSphereGoal
        anyOrientationGoal = goalsModule.anyOrientationGoal
        
        if (KinematicsSolver && KinematicChain && Goal && PointGoal && anyOrientationGoal && onSphereGoal) {
          await KinematicsSolver.initialize()
          setIkReady(true)
          
          // Try to create kinematic chain if robot frames are already available
          setupKinematicChain()
        }
      } catch (error) {
        console.log('Failed to load IK functionality:', error)
        setIkReady(false)
      }
    }
    
    loadIK()
    
    // Load target frame from localStorage after a brief delay to ensure refs are set
    setTimeout(() => {
      const storedTarget = localStorage.getItem('targetFrame')
      if (storedTarget && targetFrameRef.current) {
        try {
          const targetData = JSON.parse(storedTarget)
          // Validate the data structure
          if (targetData && 
              targetData.translation && 
              typeof targetData.translation.x === 'number' &&
              typeof targetData.translation.y === 'number' &&
              typeof targetData.translation.z === 'number' &&
              targetData.rotationMatrix &&
              Array.isArray(targetData.rotationMatrix) &&
              targetData.rotationMatrix.length === 3 &&
              targetData.rotationMatrix.every(row => Array.isArray(row) && row.length === 3)) {
            targetFrameRef.current.translation = targetData.translation
            targetFrameRef.current.rotationMatrix = targetData.rotationMatrix
            forceUpdate({}) // Re-render to show loaded target
          } else {
            console.log('Invalid stored target frame data, resetting to default')
            resetTargetToDefault()
          }
        } catch (e) {
          console.log('Failed to parse stored target frame:', e)
          console.log('Resetting target to default')
          resetTargetToDefault()
        }
      }
    }, 100)
  }, [resetTargetToDefault, forceUpdate])

  // Save to localStorage whenever values change (only on client)
  useEffect(() => { if (isClient) localStorage.setItem('joint1', joint1.toString()) }, [joint1, isClient])
  useEffect(() => { if (isClient) localStorage.setItem('joint2', joint2.toString()) }, [joint2, isClient])
  useEffect(() => { if (isClient) localStorage.setItem('joint3', joint3.toString()) }, [joint3, isClient])
  useEffect(() => { if (isClient) localStorage.setItem('joint4', joint4.toString()) }, [joint4, isClient])
  useEffect(() => { if (isClient) localStorage.setItem('joint5', joint5.toString()) }, [joint5, isClient])
  useEffect(() => { if (isClient) localStorage.setItem('joint6', joint6.toString()) }, [joint6, isClient])
  useEffect(() => { if (isClient) localStorage.setItem('joint7', joint7.toString()) }, [joint7, isClient])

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
    
    // Try to create kinematic chain if IK is already loaded
    setupKinematicChain()

    // Initialize target frame at origin
    const targetFrame = renderer.frame()
    targetFrame.translation = { x: 0, y: 0, z: 0 }
    targetFrameRef.current = targetFrame

    // Create kinematic chain from tool tip (will be set when IK loads)
    const toolEndFrame = joint7Frame.static_translate(0, 0, 0.15)
    // kinematicChainRef.current will be set when IK modules load

    // Helper function to create RGB axis visualization
    const createRGBAxis = (frame: Frame) => {
      const axisLength = 0.1 // 10cm
      const axisRadius = 0.01 // 1cm
      
      // X axis (Red)
      renderer.lineSegment(
        [{ x: 0, y: 0, z: 0 }, { x: axisLength, y: 0, z: 0 }],
        frame,
        '#ff0000',
        axisRadius,
        0
      )
      
      // Y axis (Green) 
      renderer.lineSegment(
        [{ x: 0, y: 0, z: 0 }, { x: 0, y: axisLength, z: 0 }],
        frame,
        '#00ff00', 
        axisRadius,
        0
      )
      
      // Z axis (Blue)
      renderer.lineSegment(
        [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: axisLength }],
        frame,
        '#0000ff',
        axisRadius,
        0
      )
    }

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

  const setTargetPosition = useCallback((x: number, y: number, z: number) => {
    if (!targetFrameRef.current) return
    
    targetFrameRef.current.translation = { x, y, z }
    
    // Save target frame to localStorage
    if (isClient) {
      const targetData = {
        translation: targetFrameRef.current.translation,
        rotationMatrix: targetFrameRef.current.rotationMatrix
      }
      localStorage.setItem('targetFrame', JSON.stringify(targetData))
    }
    
    // Force re-render
    forceUpdate({})
  }, [isClient, forceUpdate])

  const adjustTargetRotation = useCallback((axis: 'roll' | 'pitch' | 'yaw', degrees: number) => {
    if (!targetFrameRef.current) return
    
    const radians = degrees * Math.PI / 180
    
    // Create rotation frame - updated mapping: yaw=x, pitch=y, roll=z
    let rotationFrame: Frame
    if (axis === 'yaw') {
      rotationFrame = targetFrameRef.current.rotate_about_x(radians)
    } else if (axis === 'pitch') {
      rotationFrame = targetFrameRef.current.rotate_about_y(radians)
    } else { // roll
      rotationFrame = targetFrameRef.current.rotate_about_z(radians)
    }
    
    // Get the world transform of the rotated frame
    const worldTransform = rotationFrame.getTransformTo(null)
    
    // Update the target frame with the new world transform
    targetFrameRef.current.translation = worldTransform.translation
    targetFrameRef.current.rotationMatrix = worldTransform.rotationMatrix
    
    // Save target frame to localStorage
    if (isClient) {
      const targetData = {
        translation: targetFrameRef.current.translation,
        rotationMatrix: targetFrameRef.current.rotationMatrix
      }
      localStorage.setItem('targetFrame', JSON.stringify(targetData))
    }
    
    // Force re-render
    forceUpdate({})
  }, [isClient, forceUpdate])

  const startContinuousRotation = useCallback((axis: 'roll' | 'pitch' | 'yaw', direction: number) => {
    // Stop any existing rotation
    if (rotationIntervalRef.current) {
      clearInterval(rotationIntervalRef.current)
    }
    
    setIsRotating({ axis, direction })
    
    // Start continuous rotation at 10 degrees/second (100ms intervals for 1 degree steps)
    rotationIntervalRef.current = setInterval(() => {
      adjustTargetRotation(axis, direction * 1) // 1 degree per 100ms = 10 degrees/second
    }, 100)
  }, [adjustTargetRotation])

  const stopContinuousRotation = useCallback(() => {
    if (rotationIntervalRef.current) {
      clearInterval(rotationIntervalRef.current)
      rotationIntervalRef.current = null
    }
    setIsRotating(null)
  }, [])

  const handleXYInput = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault()
    const rect = e.currentTarget.getBoundingClientRect()
    
    let clientX, clientY
    if ('touches' in e) {
      if (e.touches.length === 0) return
      clientX = e.touches[0].clientX
      clientY = e.touches[0].clientY
    } else {
      clientX = e.clientX
      clientY = e.clientY
    }
    
    // Apply 90° clockwise rotation: UI top->robot +Y, UI left->robot +X (swapped left/right)
    const uiX = ((clientX - rect.left) / rect.width - 0.5) * 2 * WORKSPACE_BOUNDS
    const uiY = ((clientY - rect.top) / rect.height - 0.5) * 2 * WORKSPACE_BOUNDS
    const x = uiY  // UI vertical -> robot X
    const y = uiX  // UI horizontal -> robot +Y (swapped from -uiX to +uiX)
    const currentZ = targetFrameRef.current?.translation.z || 0
    setTargetPosition(x, y, currentZ)
  }

  const handleMouseMove = useCallback((e: MouseEvent) => {
    const xyArea = document.querySelector('.xy-input-area') as HTMLElement
    if (!xyArea) return
    
    const rect = xyArea.getBoundingClientRect()
    // Apply 90° clockwise rotation: UI top->robot +Y, UI left->robot +X (swapped left/right)
    const uiX = ((e.clientX - rect.left) / rect.width - 0.5) * 2 * WORKSPACE_BOUNDS
    const uiY = ((e.clientY - rect.top) / rect.height - 0.5) * 2 * WORKSPACE_BOUNDS
    const x = uiY  // UI vertical -> robot X
    const y = uiX  // UI horizontal -> robot +Y (swapped from -uiX to +uiX)
    const currentZ = targetFrameRef.current?.translation.z || 0
    setTargetPosition(x, y, currentZ)
  }, [setTargetPosition])

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
    document.removeEventListener('mousemove', handleMouseMove)
    document.removeEventListener('mouseup', handleMouseUp)
  }, [handleMouseMove])

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true)
    handleXYInput(e)
    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsDragging(true)
    handleXYInput(e)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return
    handleXYInput(e)
  }

  const handleTouchEnd = () => {
    setIsDragging(false)
  }

  const setTargetToToolTip = useCallback(() => {
    if (!rendererRef.current || !targetFrameRef.current || !robotFramesRef.current[6]) return
    
    try {
      // Get the tool tip frame (joint7Frame with tool offset)
      const toolTipFrame = robotFramesRef.current[6] // joint7Frame
      const toolEndFrame = toolTipFrame.static_translate(0, 0, 0.15) // Tool length offset
      
      // Get transform from tool tip to world
      const toolTipTransform = toolEndFrame.getTransformTo(null)
      
      // Create new target frame from this transform
      const newTargetFrame = Frame.fromTransform(toolTipTransform)
      targetFrameRef.current.translation = newTargetFrame.translation
      targetFrameRef.current.rotationMatrix = newTargetFrame.rotationMatrix
      
      // Save target frame to localStorage
      if (isClient) {
        const targetData = {
          translation: targetFrameRef.current.translation,
          rotationMatrix: targetFrameRef.current.rotationMatrix
        }
        localStorage.setItem('targetFrame', JSON.stringify(targetData))
      }
      
      // Force re-render
      forceUpdate({})
    } catch (error) {
      console.error('Error setting target to tool tip:', error)
    }
  }, [isClient, forceUpdate])

  const resetJoints = useCallback(() => {
    // Reset to default angles:
    // Joint 1: 220° → 61, Joint 2: -15° → 46, Joint 3: -40° → 39
    // Joint 4: 0° → 50, Joint 5: -80° → 28, Joint 6: 0° → 50, Joint 7: -4° → 49
    setJoint1(61)
    setJoint2(46)
    setJoint3(39)
    setJoint4(50)
    setJoint5(28)
    setJoint6(50)
    setJoint7(49)
    // Force re-render to update the robot visualization
    forceUpdate({})
  }, [forceUpdate])

  const stepIKWithCurrentJoints = useCallback(async (currentJoints: number[]) => {
    if (!ikReady || !kinematicChainRef.current || !targetFrameRef.current || !KinematicsSolver || !Goal || !PointGoal || !anyOrientationGoal || !onSphereGoal) {
      return currentJoints
    }
    
    try {
      // Create goal object with positionGoal and AnyOrientation goal
      const positionGoal = new inSphereGoal(targetFrameRef.current, 0.15)
      const orientationGoal = new anyOrientationGoal(targetFrameRef.current) 
      const goal = new Goal(positionGoal, orientationGoal)
      
      //console.log("currentJoints: ", kinematicChainRef.current.getJointAngles())
      // Calculate IK step
      const deltaTheta = KinematicsSolver.step(
        kinematicChainRef.current,
        goal,
        0.04, // maxDeltaTheta
        0.05, // damping
        [3.8327430373795477, -0.25132741228718347, -0.6911503837897545, 0.02008329210847965, -1.382300767579509, 0.008639518466239296, -0.06283185307179587] // target posture
      )
      
      // Apply joint updates
      const newJoints = [...currentJoints]
      
      for (let i = 0; i < Math.min(deltaTheta.length, 7); i++) {
        let currentAngle, newAngle;
        
        if (i === 0) {
          // Joint1 (base): 0° to 360° range
          currentAngle = newJoints[i] * 2 * Math.PI / 100
          newAngle = currentAngle + deltaTheta[i]
          newJoints[i] = (newAngle * 100) / (2 * Math.PI)
          
          if (wrapAroundJoints) {
            // Wrap around for 360° rotation (allow continuous rotation)
            while (newJoints[i] < 0) newJoints[i] += 100
            while (newJoints[i] > 100) newJoints[i] -= 100
          } else {
            // Clamp to slider range [0, 100]
            newJoints[i] = Math.max(0, Math.min(100, newJoints[i]))
          }
        } else {
          // Other joints: ±180° range
          currentAngle = (newJoints[i] - 50) * Math.PI / 50
          newAngle = currentAngle + deltaTheta[i]
          newJoints[i] = (newAngle * 50 / Math.PI) + 50
          
          if (wrapAroundJoints) {
            // Wrap around for ±180° range (slider range [0, 100])
            while (newJoints[i] < 0) newJoints[i] += 100
            while (newJoints[i] > 100) newJoints[i] -= 100
          } else {
            // Clamp to slider range [0, 100]
            newJoints[i] = Math.max(0, Math.min(100, newJoints[i]))
          }
        }
      }
      
      return newJoints
    } catch (error) {
      console.error('Error during IK step:', error)
      return currentJoints
    }
  }, [ikReady, KinematicsSolver, wrapAroundJoints])

  const stepIK = async () => {
    const currentJoints = [joint1, joint2, joint3, joint4, joint5, joint6, joint7]
    const newJoints = await stepIKWithCurrentJoints(currentJoints)
    
    // Update joint states
    setJoint1(newJoints[0])
    setJoint2(newJoints[1])
    setJoint3(newJoints[2])
    setJoint4(newJoints[3])
    setJoint5(newJoints[4])
    setJoint6(newJoints[5])
    setJoint7(newJoints[6])
  }

  const render = useCallback(() => {
    if (!canvasRef.current || !rendererRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle device pixel ratio for crisp rendering
    const dpr = window.devicePixelRatio || 1;

    // Set canvas buffer size (scaled by DPR)
    canvas.width = 400 * dpr;
    canvas.height = 400 * dpr;

    // Set CSS size (visual size unchanged)
    canvas.style.width = '400px';
    canvas.style.height = '400px';

    // Apply DPR scaling first (this only affects resolution, not coordinates)
    ctx.scale(dpr, dpr);

    // Clear canvas (use logical dimensions)
    ctx.fillStyle = BACKGROUND;
    ctx.fillRect(0, 0, 400, 400);

    // Translate to center X, 3/4 Y and apply scaling for robot visibility
    // These coordinates remain exactly the same as before
    ctx.save() // robot transform
    ctx.translate(200, 300) // Center X, 3/4 down Y (same logical position)
    ctx.scale(20, 20) // Scale up the robot for visibility (same scale)

    // Get current joint values from ref
    const { joint1, joint2, joint3, joint4, joint5, joint6, joint7 } = jointValuesRef.current

    // Update joint angles
    const jointData = {
      joint1: joint1 * 2 * Math.PI / 100, // 360° range: 0° to 360° (0 to 2π radians)
      joint2: (joint2 - 50) * Math.PI / 50,
      joint3: (joint3 - 50) * Math.PI / 50,
      joint4: (joint4 - 50) * Math.PI / 50,
      joint5: (joint5 - 50) * Math.PI / 50,
      joint6: (joint6 - 50) * Math.PI / 50,
      joint7: (joint7 - 50) * Math.PI / 50
    };

    rendererRef.current.update(0, jointData);
    rendererRef.current.calculate();

    // Create target renderer for RGB axis
    const targetRenderer = new KinematicRenderer(1);
    const targetBaseFrame = targetRenderer.frame();
    
    // Create RGB axis for target
    if (targetFrameRef.current) {
      const axisLength = 0.1; // 10cm
      const axisRadius = 0.01; // 1cm
      
      // Create a frame with the target's transform
      const targetTransform = targetFrameRef.current.getTransformTo(null);
      const displayFrame = Frame.fromTransform(targetTransform, targetBaseFrame);
      
      // X axis (Red)
      targetRenderer.lineSegment(
        [{ x: 0, y: 0, z: 0 }, { x: axisLength, y: 0, z: 0 }],
        displayFrame,
        '#ff0000',
        axisRadius,
        0
      )
      
      // Y axis (Green) 
      targetRenderer.lineSegment(
        [{ x: 0, y: 0, z: 0 }, { x: 0, y: axisLength, z: 0 }],
        displayFrame,
        '#00ff00', 
        axisRadius,
        0
      )
      
      // Z axis (Blue)
      targetRenderer.lineSegment(
        [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: axisLength }],
        displayFrame,
        '#0000ff',
        axisRadius,
        0
      )
    }

    // Create shadow renderer
    const shadowRenderer = new KinematicRenderer(1)
    const shadowBaseFrame = shadowRenderer.frame()

    // Create shadows for all components with world coordinates
    for (const component of rendererRef.current.components[0]) {
      if ((component as any).worldPoints && (component as any).worldPoints.length >= 2) {
        // Create shadow segment with world coordinates projected to ground and doubled Y
        shadowRenderer.bodySegment(
          { 
            position: { x: (component as any).worldPoints[0].x * 2, y: (component as any).worldPoints[0].y, z: 0 }, 
            radius: (component as any).first_point?.radius || (component as any).radius || 0.02
          },
          { 
            position: { x: (component as any).worldPoints[1].x * 2, y: (component as any).worldPoints[1].y, z: 0 }, 
            radius: (component as any).second_point?.radius || (component as any).radius || 0.02
          },
          shadowBaseFrame,
          SHADOW_COLOR,
          0
        )
      }
    }

    // Create shadows for target frame axes
    if (targetFrameRef.current) {
      const targetTransform = targetFrameRef.current.getTransformTo(null)
      const axisLength = 0.1
      const axisRadius = 0.01
      
      // X axis shadow
      const xEnd = targetFrameRef.current.toWorld({ x: axisLength, y: 0, z: 0 })
      shadowRenderer.lineSegment(
        [
          { x: targetTransform.translation.x * 2, y: targetTransform.translation.y, z: 0 },
          { x: xEnd.x * 2, y: xEnd.y, z: 0 }
        ],
        shadowBaseFrame,
        SHADOW_COLOR,
        axisRadius,
        0
      )
      
      // Y axis shadow
      const yEnd = targetFrameRef.current.toWorld({ x: 0, y: axisLength, z: 0 })
      shadowRenderer.lineSegment(
        [
          { x: targetTransform.translation.x * 2, y: targetTransform.translation.y, z: 0 },
          { x: yEnd.x * 2, y: yEnd.y, z: 0 }
        ],
        shadowBaseFrame,
        SHADOW_COLOR,
        axisRadius,
        0
      )
      
      // Z axis shadow
      const zEnd = targetFrameRef.current.toWorld({ x: 0, y: 0, z: axisLength })
      shadowRenderer.lineSegment(
        [
          { x: targetTransform.translation.x * 2, y: targetTransform.translation.y, z: 0 },
          { x: zEnd.x * 2, y: zEnd.y, z: 0 }
        ],
        shadowBaseFrame,
        SHADOW_COLOR,
        axisRadius,
        0
      )
    }

    // Render shadows first (nested inside robot transform)
    shadowRenderer.calculate()
    ctx.save() // shadow
    ctx.scale(1, 0.5)
    shadowRenderer.draw(ctx)
    ctx.restore() // shadow
    
    // Render robot
    rendererRef.current.draw(ctx)
    
    ctx.restore() // Restore robot transform
    
    // Render target RGB axis (outside robot transform so it uses world coordinates)
    ctx.save() // target transform
    ctx.translate(200, 300) // Same position as robot base
    ctx.scale(20, 20) // Same scale as robot
    targetRenderer.calculate()
    targetRenderer.draw(ctx)
    ctx.restore() // target transform
  }, [])

  // Update refs whenever joint values change
  useEffect(() => {
    currentJointsRef.current = [joint1, joint2, joint3, joint4, joint5, joint6, joint7]
    jointValuesRef.current = { joint1, joint2, joint3, joint4, joint5, joint6, joint7 }
  }, [joint1, joint2, joint3, joint4, joint5, joint6, joint7])

  // Auto-step functionality
  useEffect(() => {
    if (autoStep && ikReady) {
      autoStepIntervalRef.current = setInterval(async () => {
        const newJoints = await stepIKWithCurrentJoints(currentJointsRef.current)
        
        // Update both state and ref
        setJoint1(newJoints[0])
        setJoint2(newJoints[1])
        setJoint3(newJoints[2])
        setJoint4(newJoints[3])
        setJoint5(newJoints[4])
        setJoint6(newJoints[5])
        setJoint7(newJoints[6])
        currentJointsRef.current = newJoints
      }, 10)
    } else {
      if (autoStepIntervalRef.current) {
        clearInterval(autoStepIntervalRef.current)
        autoStepIntervalRef.current = null
      }
    }

    return () => {
      if (autoStepIntervalRef.current) {
        clearInterval(autoStepIntervalRef.current)
      }
    }
  }, [autoStep, ikReady, stepIKWithCurrentJoints])

  // Cleanup event listeners and intervals on unmount
  useEffect(() => {
    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
      if (rotationIntervalRef.current) {
        clearInterval(rotationIntervalRef.current)
      }
    }
  }, [])

  // Render at 60Hz consistently
  useEffect(() => {
    const intervalId = setInterval(() => {
      render()
    }, 1000 / 60)

    return () => {
      clearInterval(intervalId)
    }
  }, [render])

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
          <h3>Joint Control</h3>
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
              <span>{(joint1 * 360 / 100).toFixed(0)}°</span>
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
            
            <div className="input-group">
              <label>Joint Limits</label>
              <label className="toggle-container">
                <input
                  type="checkbox"
                  checked={wrapAroundJoints}
                  onChange={(e) => setWrapAroundJoints(e.target.checked)}
                />
                <span className="toggle-slider"></span>
              </label>
              <small style={{ color: '#666', fontSize: '0.8rem' }}>
                {wrapAroundJoints ? 'Wrap around' : 'Clip at limits'}
              </small>
            </div>

            <div className="input-group">
              <button 
                type="button"
                className="step-button"
                onClick={resetJoints}
                style={{ fontSize: '0.9rem', padding: '0.5rem 1rem' }}
              >
                Reset Joints
              </button>
            </div>
          </form>
        </div>

        <div className="ik-section">
          <h3>Inverse Kinematics</h3>
          <form className="controls-form">
            <div className="input-group">
              <label>Auto Step</label>
              <label className="toggle-container">
                <input
                  type="checkbox"
                  checked={autoStep}
                  onChange={(e) => setAutoStep(e.target.checked)}
                  disabled={!ikReady}
                />
                <span className="toggle-slider"></span>
              </label>
              <small style={{ color: '#666', fontSize: '0.8rem' }}>
                {autoStep ? 'Running at 30Hz' : 'Manual control'}
              </small>
            </div>

            <div className="input-group">
              <button 
                type="button"
                className="step-button"
                onClick={stepIK}
                disabled={!ikReady || autoStep}
              >
                IK Step
              </button>
            </div>

            <div className="input-group">
              <button 
                type="button"
                className="target-button"
                onClick={setTargetToToolTip}
              >
                Set Target to Tool Tip
              </button>
            </div>

            <div className="input-group">
              <label>Target Position</label>
              <div className="target-controls">
                <div className="xy-input-container">
                  <div 
                    className="xy-input-area"
                    onMouseDown={handleMouseDown}
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                  >
                    <div 
                      className="target-indicator"
                      style={{
                        // Inverse transformation: robot X->UI vertical, robot Y->UI horizontal (swapped left/right)
                        left: `${((targetFrameRef.current?.translation.y || 0) / WORKSPACE_BOUNDS + 1) * 50}%`,
                        top: `${((targetFrameRef.current?.translation.x || 0) / WORKSPACE_BOUNDS + 1) * 50}%`
                      }}
                    ></div>
                  </div>
                  <small>X-Y Plane (±{WORKSPACE_BOUNDS}m)</small>
                </div>
                <div className="z-control">
                  <input
                    type="range"
                    min="0"
                    max={WORKSPACE_BOUNDS}
                    step="0.01"
                    value={WORKSPACE_BOUNDS - (targetFrameRef.current?.translation.z || 0)}
                    onChange={(e) => {
                      const currentX = targetFrameRef.current?.translation.x || 0
                      const currentY = targetFrameRef.current?.translation.y || 0
                      const zValue = WORKSPACE_BOUNDS - Number(e.target.value)
                      setTargetPosition(currentX, currentY, zValue)
                    }}
                    style={{ writingMode: 'bt-lr', transform: 'rotate(90deg)' }}
                  />
                  <small>Z: {(targetFrameRef.current?.translation.z || 0).toFixed(2)}m</small>
                </div>
              </div>
            </div>

            <div className="input-group">
              <label>Tool Frame Orientation</label>
              <div className="rotation-controls">
                <div className="rotation-axis">
                  <label>Roll</label>
                  <div className="rotation-buttons">
                    <button 
                      type="button"
                      className="rotation-btn"
                      onClick={() => adjustTargetRotation('roll', -5)}
                      onMouseDown={() => startContinuousRotation('roll', -10)}
                      onMouseUp={stopContinuousRotation}
                      onMouseLeave={stopContinuousRotation}
                      onTouchStart={() => startContinuousRotation('roll', -10)}
                      onTouchEnd={stopContinuousRotation}
                    >
                      -5°
                    </button>
                    <button 
                      type="button"
                      className="rotation-btn"
                      onClick={() => adjustTargetRotation('roll', 5)}
                      onMouseDown={() => startContinuousRotation('roll', 10)}
                      onMouseUp={stopContinuousRotation}
                      onMouseLeave={stopContinuousRotation}
                      onTouchStart={() => startContinuousRotation('roll', 10)}
                      onTouchEnd={stopContinuousRotation}
                    >
                      +5°
                    </button>
                  </div>
                </div>
                <div className="rotation-axis">
                  <label>Pitch</label>
                  <div className="rotation-buttons">
                    <button 
                      type="button"
                      className="rotation-btn"
                      onClick={() => adjustTargetRotation('pitch', -5)}
                      onMouseDown={() => startContinuousRotation('pitch', -10)}
                      onMouseUp={stopContinuousRotation}
                      onMouseLeave={stopContinuousRotation}
                      onTouchStart={() => startContinuousRotation('pitch', -10)}
                      onTouchEnd={stopContinuousRotation}
                    >
                      -5°
                    </button>
                    <button 
                      type="button"
                      className="rotation-btn"
                      onClick={() => adjustTargetRotation('pitch', 5)}
                      onMouseDown={() => startContinuousRotation('pitch', 10)}
                      onMouseUp={stopContinuousRotation}
                      onMouseLeave={stopContinuousRotation}
                      onTouchStart={() => startContinuousRotation('pitch', 10)}
                      onTouchEnd={stopContinuousRotation}
                    >
                      +5°
                    </button>
                  </div>
                </div>
                <div className="rotation-axis">
                  <label>Yaw</label>
                  <div className="rotation-buttons">
                    <button 
                      type="button"
                      className="rotation-btn"
                      onClick={() => adjustTargetRotation('yaw', -5)}
                      onMouseDown={() => startContinuousRotation('yaw', -10)}
                      onMouseUp={stopContinuousRotation}
                      onMouseLeave={stopContinuousRotation}
                      onTouchStart={() => startContinuousRotation('yaw', -10)}
                      onTouchEnd={stopContinuousRotation}
                    >
                      -5°
                    </button>
                    <button 
                      type="button"
                      className="rotation-btn"
                      onClick={() => adjustTargetRotation('yaw', 5)}
                      onMouseDown={() => startContinuousRotation('yaw', 10)}
                      onMouseUp={stopContinuousRotation}
                      onMouseLeave={stopContinuousRotation}
                      onTouchStart={() => startContinuousRotation('yaw', 10)}
                      onTouchEnd={stopContinuousRotation}
                    >
                      +5°
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}