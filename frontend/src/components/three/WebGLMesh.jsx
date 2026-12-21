import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, BufferGeometry, DoubleSide, Float32BufferAttribute } from 'three'
import { triangles, vertices, randomSequence } from './geometry'

// Barycentric coordinates give every facet a fine internal grid and
// antialiased amber edges without a second mesh or postprocessing pass.
const vertexShader = `
  attribute vec3 bary;
  varying vec3 coord;
  varying float shade;
  void main(){
    coord=bary;
    vec3 n=normalize(normalMatrix*normal);
    if(n.z<0.0) n=-n;
    shade=.44+.56*dot(n,normalize(vec3(-.62,.8,.32)));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`
const fragmentShader = `
  varying vec3 coord;
  varying float shade;
  void main(){
    vec3 width=max(fwidth(coord),vec3(.00001));
    vec3 pix=coord/width;
    float d=min(pix.x,min(pix.y,pix.z));
    float vertexDistance=length((coord-vec3(1.,0.,0.))/width);
    vertexDistance=min(vertexDistance,length((coord-vec3(0.,1.,0.))/width));
    vertexDistance=min(vertexDistance,length((coord-vec3(0.,0.,1.))/width));
    vec3 lines=abs(fract(coord*25.+.5)-.5)/(width*25.);
    float grid=1.-smoothstep(.0,1.15,min(lines.x,min(lines.y,lines.z)));
    float dotField=1.-smoothstep(.15,1.35,length(lines.xy));
    float edge=1.-smoothstep(.35,1.8,d);
    float luster=.23*exp(-d*.18)+.14*exp(-d*.044);
    float flash=1.4*exp(-vertexDistance*.12);
    float light=luster+edge*.88+flash+(.08+shade*.27)*grid+dotField*.44;
    vec3 color=mix(vec3(.032,.027,.016),vec3(.33,.173,.032),shade*shade);
    color+=vec3(1.,.63,.19)*light;
    color+=vec3(1.,.9,.73)*(edge*.26+flash*.48+dotField*.22);
    float alpha=min(1.,.16+shade*.34+light*.8);
    gl_FragColor=vec4(color,alpha);
  }
`
function lattice() {
  const geom = new BufferGeometry()
  const xyz = [],
    bary = []
  for (const face of triangles) {
    face.forEach((i) => xyz.push(...vertices[i]))
    bary.push(1, 0, 0, 0, 1, 0, 0, 0, 1)
  }
  geom.setAttribute('position', new Float32BufferAttribute(xyz, 3))
  geom.setAttribute('bary', new Float32BufferAttribute(bary, 3))
  geom.computeVertexNormals()
  return geom
}
function Particles({ position, size, glow, opacity }) {
  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[position, 3]} />
      </bufferGeometry>
      <shaderMaterial
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
        uniforms={{ size: { value: size }, atmosphere: { value: glow }, strength: { value: opacity } }}
        vertexShader={`uniform float size; void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=size*(.83+.07*mv.z);
      }`}
        fragmentShader={`uniform bool atmosphere; uniform float strength;
        void main(){
          float d=length(gl_PointCoord-.5)*2.;
          float a=atmosphere ? pow(max(0.,1.-d),3.) : 1.-smoothstep(.55,1.,d);
          gl_FragColor=vec4(atmosphere?vec3(1.,.44,.05):vec3(1.,.85,.54),a*strength);
        }`}
      />
    </points>
  )
}
function Object3D({ pointer, stopped, onReady }) {
  const group = useRef(),
    orbit = useRef()
  const time = useRef(0),
    first = useRef(true)
  const [geometry, corners, specks] = useMemo(() => {
    const random = randomSequence(),
      pts = []
    for (let i = 0; i < 950; i++) {
      const a = random() * 2 * Math.PI,
        b = random() * 2 - 1,
        k = Math.sqrt(1 - b * b)
      const r = 0.86 + random() ** 2 * 0.44
      pts.push(r * k * Math.sin(a), r * b, r * k * Math.cos(a))
    }
    return [lattice(), new Float32Array(vertices.flat()), new Float32Array(pts)]
  }, [])
  const { gl, size, viewport, invalidate } = useThree()
  useEffect(() => {
    const canvas = gl.domElement
    const lost = () => {
      onReady(false)
      first.current = true
    }
    const resume = () => invalidate()
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', resume)
    return () => {
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', resume)
      geometry.dispose()
    }
  }, [gl, invalidate, geometry, onReady])
  useFrame((_, delta) => {
    if (first.current) {
      onReady(true)
      first.current = false
    }
    if (stopped) return
    const t = (time.current += Math.min(delta, 0.05))
    group.current.rotation.y += (t * 0.076 + pointer.current.x * 0.46 - group.current.rotation.y) * 0.065
    group.current.rotation.x +=
      (Math.sin(t * 0.26) * 0.14 + pointer.current.y * 0.42 - group.current.rotation.x) * 0.065
    group.current.position.y = Math.sin(t * 0.65) * 0.025
    orbit.current.rotation.y = -t * 0.052
  })
  const factor = (size.width * viewport.dpr) / 640
  return (
    <>
      <group ref={group}>
        <mesh geometry={geometry}>
          <shaderMaterial
            vertexShader={vertexShader}
            fragmentShader={fragmentShader}
            side={DoubleSide}
            transparent
            depthWrite={false}
          />
        </mesh>
        <Particles position={corners} size={54 * factor} glow opacity={1.15} />
        <Particles position={corners} size={7 * factor} glow={false} opacity={1} />
      </group>
      <group ref={orbit}>
        <Particles position={specks} size={2 * factor} glow={false} opacity={0.7} />
      </group>
    </>
  )
}
export default function WebGLMesh(props) {
  const radius = 1.515
  return (
    <div className="gl-gem">
      <Canvas
        orthographic
        camera={{
          left: -radius,
          right: radius,
          top: radius,
          bottom: -radius,
          near: 0.1,
          far: 20,
          position: [0, 0, 4],
        }}
        dpr={[1, 1.65]}
        gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
        frameloop={props.stopped ? 'demand' : 'always'}
      >
        <Object3D {...props} />
      </Canvas>
    </div>
  )
}
