// Draws the UI's ink line around 3D shapes by finding jumps and folds in depth.
// The camera is orthographic, so depth is linear and flat surfaces stay clean.
import * as THREE from 'three';

export const LINE = { width: 1.25, strength: .85, color: 0x4b2e22 }; // tune the look here

export function createOutline(renderer, scene, camera) {
  const size = new THREE.Vector2();
  const target = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType });
  target.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
  const material = new THREE.ShaderMaterial({
    uniforms: {
      tColor: { value: target.texture }, tDepth: { value: target.depthTexture },
      step: { value: new THREE.Vector2() }, range: { value: camera.far - camera.near },
      ink: { value: new THREE.Color(LINE.color) }, strength: { value: LINE.strength },
    },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D tColor, tDepth; uniform vec2 step; uniform float range, strength; uniform vec3 ink; varying vec2 vUv;
      float d(vec2 o) { return texture2D(tDepth, vUv + o * step).x * range; }
      float fold(vec2 o, float c) { return abs(d(o) + d(-o) - 2.0 * c); }
      void main() {
        float c = d(vec2(0.0));
        float e = max(max(fold(vec2(1.0, 0.0), c), fold(vec2(0.0, 1.0), c)),
                      max(fold(vec2(0.7, 0.7), c), fold(vec2(0.7, -0.7), c)));
        float line = smoothstep(0.035, 0.11, e) * strength;
        gl_FragColor = vec4(mix(texture2D(tColor, vUv).rgb, ink, line), 1.0);
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Scene();
  quad.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  return () => {
    renderer.getDrawingBufferSize(size);
    if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y);
    const px = LINE.width * renderer.getPixelRatio();
    material.uniforms.step.value.set(px / size.x, px / size.y);
    renderer.setRenderTarget(target); renderer.render(scene, camera);
    renderer.setRenderTarget(null); renderer.render(quad, flat);
  };
}
