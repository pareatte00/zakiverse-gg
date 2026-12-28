import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, ShaderMaterial, type WebGLRenderer } from "three"

export const GLITTER = {
  rare:      [ "#4f9dff", "#8cc2ff" ],
  epic:      [ "#a45cff", "#cb9cff" ],
  legendary: [ "#ffb02e", "#ffc65c", "#ffe0a0" ],
  prismatic: [ "#ff86cb", "#74d2ff", "#b08fff", "#83f7bd", "#ffd479" ],
}

interface Spark {
  at:     number[]
  speed:  number[]
  life:   number
  size:   number
  colour: Color
}

/** Fine round sparks that fall and twinkle. */
export class Glitter {
  readonly geometry = new BufferGeometry()
  readonly material = new ShaderMaterial({
    transparent:  true,
    depthWrite:   false,
    blending:     AdditiveBlending,
    uniforms:     { uSize: { value: 1 }},
    vertexShader: `
      attribute vec3 colour; attribute vec2 look; uniform float uSize; varying vec3 vColour; varying float vLight;
      void main() {
        vColour = colour; vLight = look.y;
        vec4 at = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = look.x * uSize / -at.z;
        gl_Position = projectionMatrix * at;
      }`,
    fragmentShader: `
      varying vec3 vColour; varying float vLight;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(mix(vColour, vec3(1.0), 0.45 * smoothstep(0.25, 0.0, d)), (smoothstep(0.38, 0.2, d) + 0.35 * pow(max(0.0, 1.0 - d), 2.0)) * vLight);
        #include <colorspace_fragment>
      }`,
  })
  private readonly at:     Float32Array
  private readonly look:   Float32Array
  private readonly colour: Float32Array
  private readonly speed:  Float32Array
  private readonly age:    Float32Array
  private readonly life:   Float32Array
  private next = 0

  constructor(private readonly count: number) {
    this.at = new Float32Array(count * 3)
    this.colour = new Float32Array(count * 3)
    this.speed = new Float32Array(count * 3)
    this.look = new Float32Array(count * 2)
    this.age = new Float32Array(count).fill(9)
    this.life = new Float32Array(count).fill(1)
    this.geometry.setAttribute("position", new BufferAttribute(this.at, 3))
    this.geometry.setAttribute("colour", new BufferAttribute(this.colour, 3))
    this.geometry.setAttribute("look", new BufferAttribute(this.look, 2))
  }

  emit({ at, speed, life, size, colour }: Spark) {
    const i = this.next = (this.next + 1) % this.count

    this.at.set(at, i * 3)
    this.speed.set(speed, i * 3)
    colour.toArray(this.colour, i * 3)
    this.look[i * 2] = size
    this.life[i] = life
    this.age[i] = 0
  }

  update(dt: number, gl: WebGLRenderer, height: number) {
    const { at, look, speed, age, life } = this

    this.material.uniforms.uSize.value = height * gl.getPixelRatio() * 2

    for (let i = 0; i < this.count; i++) {
      age[i] += dt

      const part = age[i] / life[i]

      if (part >= 1) {
        look[i * 2 + 1] = 0
        continue
      }

      speed[i * 3 + 1] -= 0.55 * dt
      for (let axis = 0; axis < 3; axis++) at[i * 3 + axis] += speed[i * 3 + axis] * dt
      look[i * 2 + 1] = Math.min(1, part * 8) * (1 - part) * (0.55 + 0.45 * Math.sin(age[i] * 16 + i))
    }
    for (const name of [ "position", "colour", "look" ]) this.geometry.attributes[name].needsUpdate = true
  }
}
