# Curvelo browser and route checks

## 0.2.1 · December 2026

- `npm run build` and `cargo fmt --check` passed. The Pages build serves under `/WorldCurvelo3D/`.
- `scripts/route.mjs` sampled the Centro road line at intervals no larger than 0.5 m. Both directions: 1,483.394 m, 2,999 samples each, no blocked samples after fitting the Prefeitura to the northern portion of the lot. Largest adjacent ground difference: 0.098 m. This automated geometry check does not verify real pedestrian access.
- `scripts/play.mjs` exercised a fresh desktop session and an emulated 390 × 844 touch session, using a real Chromium WebGL 2 context with SwiftShader. It checks era switching, notes, compass destination selection, movement, solid walls, reverse, turning, night rain, saved discoveries, joystick input and touch interaction.
- A short on-device rendering sample during the 0.2.1 visual pass used headless Chrome on Apple M5 Pro, ANGLE Metal, 1,280 × 720 CSS pixels at device scale 1, **Alta**, dry afternoon. Standing at São Geraldo, eye `(102, 8.144, -693)`, yaw −0.571, pitch 0.25 radians, the animation callback interval was 16.7 ms median and 17.1 ms p95 over 60 frames after five warm-up frames. The sampled frame reported 46 draws and 481,166 triangles. This is one stationary view. Physical mobile performance and sustained traversal frame times are unmeasured.
- Music master: 48 kHz stereo, 3,840,000 frames, peak −1.50 dBFS, no clipped samples. Loop seam step 0.00061 versus ordinary p99.9 step 0.05472. These are signal checks, not a listening review.
