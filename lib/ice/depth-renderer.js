import { QUAD_VS, createProgram, createQuad, fitCanvas, loseContext } from './gl.js';
import { DEPTH_STRENGTH, GRADE } from './config.js';

const FS = `precision highp float;
uniform sampler2D uColor; uniform sampler2D uDepth;
uniform vec2 uPointer; uniform vec2 uStrength; uniform vec2 uCoverScale;
uniform float uHue; uniform float uSat; uniform float uExposure; uniform float uGrade;
varying vec2 vUv;
vec3 hueShift(vec3 c, float a){ const vec3 k = vec3(0.57735); float ca = cos(a);
  return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - ca); }
void main(){
  vec2 uv = (vUv - 0.5) * uCoverScale + 0.5;
  float depth = texture2D(uDepth, uv).r;
  vec2 displaced = uv + uPointer * uStrength * (depth - 0.5) * 2.0;
  displaced = clamp(displaced, vec2(0.008), vec2(0.992));
  vec3 c = texture2D(uColor, displaced).rgb;
  vec3 g = hueShift(c, uHue);
  float l = dot(g, vec3(0.2126, 0.7152, 0.0722));
  g = clamp(mix(vec3(l), g, uSat) * uExposure, 0.0, 1.0);
  gl_FragColor = vec4(mix(c, g, uGrade), 1.0);
}`;

export class DepthRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error('WebGL is not available');
    this.gl = gl;
    this.program = createProgram(gl, QUAD_VS, FS);
    gl.useProgram(this.program);
    this.buffer = createQuad(gl, this.program);
    const u = (n) => gl.getUniformLocation(this.program, n);
    this.u = { color: u('uColor'), depth: u('uDepth'), pointer: u('uPointer'), strength: u('uStrength'), cover: u('uCoverScale'),
      hue: u('uHue'), sat: u('uSat'), exposure: u('uExposure'), grade: u('uGrade') };
    gl.uniform1i(this.u.color, 0); gl.uniform1i(this.u.depth, 1);
    gl.uniform2f(this.u.strength, DEPTH_STRENGTH.x, DEPTH_STRENGTH.y);
    gl.uniform1f(this.u.hue, GRADE.hue); gl.uniform1f(this.u.sat, GRADE.saturation);
    gl.uniform1f(this.u.exposure, GRADE.exposure); gl.uniform1f(this.u.grade, GRADE.strength);
    this.textures = [this.texture(), this.texture()];
    this.current = -1;
  }

  texture() {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }

  /** Cover-fit scale for a 16:9 frame on the current canvas. */
  coverScale() {
    const view = this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight), image = 1920 / 1080;
    return view > image ? [1, image / view] : [view / image, 1];
  }

  draw(frame, pointer) {
    const gl = this.gl;
    if (!frame || !fitCanvas(this.canvas)) return;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    if (frame.index !== this.current) {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.textures[0]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, frame.color);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.textures[1]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, frame.depth);
      this.current = frame.index;
    }
    const [cx, cy] = this.coverScale();
    gl.uniform2f(this.u.cover, cx, cy);
    gl.uniform2f(this.u.pointer, pointer.x, pointer.y);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  destroy() {
    const gl = this.gl;
    this.textures.forEach((t) => gl.deleteTexture(t));
    gl.deleteBuffer(this.buffer); gl.deleteProgram(this.program);
    loseContext(gl);
  }
}
