// Bodycam post-processing shader
export const BodycamShader = {
  uniforms: {
    tDiffuse: { value: null },
    time: { value: 0.0 },
    resolution: { value: null },
    distortionAmount: { value: 0.3 },
    grainAmount: { value: 0.15 },
    vignetteAmount: { value: 0.8 },
    scanlineIntensity: { value: 0.08 },
    scanMode: { value: 0.0 },         // 0 = normal, 1 = scanning
    chromaticAberration: { value: 0.003 },
    brightness: { value: 1.0 },
    contrast: { value: 1.1 },
  },

  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,

  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float time;
    uniform vec2 resolution;
    uniform float distortionAmount;
    uniform float grainAmount;
    uniform float vignetteAmount;
    uniform float scanlineIntensity;
    uniform float scanMode;
    uniform float chromaticAberration;
    uniform float brightness;
    uniform float contrast;

    varying vec2 vUv;

    // Random hash
    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    // Film grain
    float grain(vec2 uv, float t) {
      return hash(uv * resolution + fract(t) * 1000.0) * 2.0 - 1.0;
    }

    // Fish-eye distortion
    vec2 fishEye(vec2 uv, float amount) {
      vec2 center = uv - 0.5;
      float r = length(center);
      float theta = atan(center.y, center.x);
      float distorted = r * (1.0 + amount * r * r);
      return vec2(0.5) + distorted * vec2(cos(theta), sin(theta));
    }

    // Vignette
    float vignette(vec2 uv, float amount) {
      vec2 center = uv - 0.5;
      float dist = length(center);
      return 1.0 - smoothstep(0.3, 0.9, dist * amount);
    }

    // Scanlines
    float scanlines(vec2 uv, float t) {
      float line = sin(uv.y * resolution.y * 0.5 + t * 2.0) * 0.5 + 0.5;
      return mix(1.0, line, scanlineIntensity);
    }

    // Interlacing
    float interlace(vec2 uv) {
      return mod(floor(uv.y * resolution.y), 2.0) * 0.03;
    }

    // VHS distortion
    float vhsOffset(vec2 uv, float t) {
      float noise = hash(vec2(floor(uv.y * 40.0), floor(t * 20.0)));
      float bigNoise = hash(vec2(floor(t * 2.0), 0.0));
      float offset = 0.0;
      if (bigNoise > 0.98) {
        offset = (noise - 0.5) * 0.02;
      }
      return offset;
    }

    void main() {
      // Apply fish-eye distortion
      vec2 distortedUV = fishEye(vUv, distortionAmount);

      // VHS horizontal offset
      float hOffset = vhsOffset(distortedUV, time);
      distortedUV.x += hOffset;

      // Bounds check
      if (distortedUV.x < 0.0 || distortedUV.x > 1.0 ||
          distortedUV.y < 0.0 || distortedUV.y > 1.0) {
        gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
        return;
      }

      // Chromatic aberration
      float ca = chromaticAberration + hOffset * 0.5;
      vec2 caDir = normalize(distortedUV - 0.5) * ca;
      float r = texture2D(tDiffuse, distortedUV + caDir).r;
      float g = texture2D(tDiffuse, distortedUV).g;
      float b = texture2D(tDiffuse, distortedUV - caDir).b;
      vec3 color = vec3(r, g, b);

      // Brightness & contrast
      color = (color - 0.5) * contrast + 0.5;
      color *= brightness;

      // Scanlines
      color *= scanlines(distortedUV, time);

      // Interlacing
      color -= interlace(distortedUV);

      // Film grain
      float g_noise = grain(distortedUV, time) * grainAmount;
      color += vec3(g_noise);

      // Vignette
      color *= vignette(vUv, vignetteAmount);

      // Scan mode overlay
      if (scanMode > 0.01) {
        // Green tint
        float greenTint = scanMode * 0.4;
        color.r *= (1.0 - greenTint * 0.5);
        color.g *= (1.0 + greenTint);
        color.b *= (1.0 - greenTint * 0.3);

        // Scan grid lines
        float gridX = abs(sin(distortedUV.x * 60.0 + time * 3.0));
        float gridY = abs(sin(distortedUV.y * 60.0 + time * 2.0));
        float grid = max(
          smoothstep(0.95, 1.0, gridX),
          smoothstep(0.95, 1.0, gridY)
        ) * scanMode * 0.3;
        color += vec3(0.0, grid, grid * 0.3);

        // Scan sweep line
        float sweep = sin(time * 4.0) * 0.5 + 0.5;
        float sweepLine = smoothstep(0.0, 0.02, abs(distortedUV.y - sweep));
        color += vec3(0.0, (1.0 - sweepLine) * scanMode * 0.2, 0.0);
      }

      // Occasional VHS glitch frames
      float glitchChance = hash(vec2(floor(time * 30.0), 1.0));
      if (glitchChance > 0.995) {
        color = vec3(dot(color, vec3(0.299, 0.587, 0.114)));
        color += vec3(0.0, 0.02, 0.0);
      }

      // Timestamp bar at bottom (subtle dark overlay)
      if (vUv.y < 0.05) {
        color *= 0.3;
      }

      // Clamp
      color = clamp(color, 0.0, 1.0);

      gl_FragColor = vec4(color, 1.0);
    }
  `
};
