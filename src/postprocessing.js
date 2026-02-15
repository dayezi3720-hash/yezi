import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BodycamShader } from './shaders/bodycam.js';

export function createPostProcessing(renderer, scene, camera) {
  const composer = new EffectComposer(renderer);

  // Standard render pass
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  // Bodycam effect pass
  const bodycamPass = new ShaderPass(BodycamShader);
  bodycamPass.uniforms.resolution.value = new THREE.Vector2(
    window.innerWidth, window.innerHeight
  );
  composer.addPass(bodycamPass);

  function update(elapsed, isScanning) {
    bodycamPass.uniforms.time.value = elapsed;
    bodycamPass.uniforms.scanMode.value = THREE.MathUtils.lerp(
      bodycamPass.uniforms.scanMode.value,
      isScanning ? 1.0 : 0.0,
      0.1
    );
  }

  function render() {
    composer.render();
  }

  function resize() {
    composer.setSize(window.innerWidth, window.innerHeight);
    bodycamPass.uniforms.resolution.value.set(
      window.innerWidth, window.innerHeight
    );
  }

  return { update, render, resize };
}
