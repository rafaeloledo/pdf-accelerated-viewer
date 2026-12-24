// Vector stroke smoothing, GPU segment packing, hit-testing, and persistence

export const STROKE_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aQuad;
layout(location = 1) in vec3 aP0; // x0, y0, r0 in page-local 1x world coords
layout(location = 2) in vec3 aP1; // x1, y1, r1 in page-local 1x world coords

uniform vec4 uCamera;     // camX, camY, 2*zoom/vpW, 2*zoom/vpH
uniform vec2 uPageOffset; // page.x, page.y in world coords
uniform float uAaWorld;

out vec2 vWorld;
out vec3 vP0;
out vec3 vP1;

void main() {
  vec2 p0 = uPageOffset + aP0.xy;
  vec2 p1 = uPageOffset + aP1.xy;
  vec2 d = p1 - p0;
  float len = length(d);
  vec2 dir = (len > 1e-5) ? (d / len) : vec2(1.0, 0.0);
  vec2 perp = vec2(-dir.y, dir.x);
  float pad = max(aP0.z, aP1.z) + uAaWorld * 2.5;

  vec2 local = vec2(
    mix(-pad, len + pad, aQuad.x),
    mix(-pad, pad, aQuad.y)
  );
  vec2 world = p0 + dir * local.x + perp * local.y;
  vec2 ndc = (world - uCamera.xy) * uCamera.zw;
  ndc.y = -ndc.y;
  gl_Position = vec4(ndc, 0.0, 1.0);

  vWorld = world;
  vP0 = vec3(p0, aP0.z);
  vP1 = vec3(p1, aP1.z);
}`;

export const STROKE_FS = `#version 300 es
precision highp float;
in vec2 vWorld;
in vec3 vP0;
in vec3 vP1;

uniform vec3 uColor;
uniform float uAlpha;
uniform float uAaWorld;

out vec4 outColor;

void main() {
  vec2 pa = vWorld - vP0.xy;
  vec2 ba = vP1.xy - vP0.xy;
  float denom = dot(ba, ba);
  float t = (denom > 1e-6) ? clamp(dot(pa, ba) / denom, 0.0, 1.0) : 0.0;
  float r = mix(vP0.z, vP1.z, t);
  float dist = length(pa - ba * t) - r;
  float aa = max(fwidth(dist), max(0.0001, uAaWorld * 0.5));
  float cov = dist <= 0.0 ? 1.0 : (1.0 - smoothstep(0.0, aa, dist));
  if (cov <= 0.002) discard;
  outColor = vec4(uColor, cov * uAlpha);
}`;

export const COMPOSITE_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
out vec2 vUv;
void main() {
  gl_Position = vec4(aPos * 2.0 - 1.0, 0.0, 1.0);
  vUv = aPos;
}`;

export const COMPOSITE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform float uOpacity;
uniform int uMultiply; // 1 = multiply blend (light modes), 0 = normal alpha (night mode)
out vec4 outColor;

void main() {
  vec4 t = texture(uTex, vUv);
  if (t.a <= 0.002) discard;
  if (uMultiply == 1) {
    vec3 col = mix(vec3(1.0), t.rgb, t.a * uOpacity);
    outColor = vec4(col, 1.0);
  } else {
    outColor = vec4(t.rgb, t.a * uOpacity * 0.68);
  }
}`;

export function hexToRgbNorm(hex) {
  const clean = (hex || "#000000").replace("#", "");
  const full = clean.length === 3
    ? clean.split("").map((c) => c + c).join("")
    : clean.padEnd(6, "0");
  const n = parseInt(full, 16);
  return [
    ((n >> 16) & 255) / 255,
    ((n >> 8) & 255) / 255,
    (n & 255) / 255,
  ];
}

function quadBezier(a, b, c, t) {
  const mt = 1 - t;
  return mt * mt * a + 2 * mt * t * b + t * t * c;
}

/**
 * Light Laplacian + Chaikin-style point relaxation that keeps endpoints fixed
 * and removes hand/mouse micro-tremor without shrinking curves.
 */
export function relaxStrokePoints(points, passes = 2, strength = 0.42) {
  if (points.length < 4) return points;
  let cur = points;
  for (let pass = 0; pass < passes; pass++) {
    const next = new Array(cur.length);
    next[0] = cur[0];
    next[cur.length - 1] = cur[cur.length - 1];
    for (let i = 1; i < cur.length - 1; i++) {
      const prev = cur[i - 1];
      const self = cur[i];
      const after = cur[i + 1];
      const avgX = (prev.x + after.x) * 0.5;
      const avgY = (prev.y + after.y) * 0.5;
      const avgP = ((prev.p ?? 0.6) + (after.p ?? 0.6)) * 0.5;
      const avgT = ((prev.t ?? 0) + (after.t ?? 0)) * 0.5;
      next[i] = {
        x: self.x + (avgX - self.x) * strength,
        y: self.y + (avgY - self.y) * strength,
        p: (self.p ?? 0.6) + (avgP - (self.p ?? 0.6)) * strength,
        t: (self.t ?? 0) + (avgT - (self.t ?? 0)) * strength,
      };
    }
    cur = next;
  }
  return cur;
}

function perpDistSq(pt, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-8) {
    return (pt.x - a.x) ** 2 + (pt.y - a.y) ** 2;
  }
  const t = Math.max(0, Math.min(1, ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / lenSq));
  const px = a.x + dx * t;
  const py = a.y + dy * t;
  return (pt.x - px) ** 2 + (pt.y - py) ** 2;
}

/**
 * Ramer-Douglas-Peucker simplification to drop redundant collinear/jitter points.
 */
export function simplifyStrokePoints(points, epsilon) {
  if (points.length < 4 || epsilon <= 0) return points;
  const epsSq = epsilon * epsilon;
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];

  while (stack.length > 0) {
    const [start, end] = stack.pop();
    let maxDistSq = 0;
    let index = -1;
    for (let i = start + 1; i < end; i++) {
      const d = perpDistSq(points[i], points[start], points[end]);
      if (d > maxDistSq) {
        maxDistSq = d;
        index = i;
      }
    }
    if (maxDistSq > epsSq && index !== -1) {
      keep[index] = 1;
      stack.push([start, index], [index, end]);
    }
  }

  const out = [];
  for (let i = 0; i < points.length; i++) {
    if (keep[i]) out.push(points[i]);
  }
  return out;
}

/**
 * Tessellate a vector stroke into instanced tapered capsule segments
 * using a variation-diminishing C1 Quadratic Midpoint B-Spline (zero overshoot/wobble).
 * Returns Float32Array of [x0, y0, r0, x1, y1, r1, ...].
 */
export function buildStrokeSegments(stroke, predictedPoints = null) {
  const basePts = stroke.points;
  const rawPts =
    predictedPoints && predictedPoints.length > 0 && basePts.length > 0
      ? basePts.concat(predictedPoints)
      : basePts;
  const n = rawPts.length;
  if (n === 0) return new Float32Array(0);

  const baseR = Math.max(0.3, stroke.width * 0.5);
  const isHighlighter = stroke.tool === "highlighter";
  const hasPressure = Boolean(stroke.hasPressure);
  const penStyle = stroke.penStyle || (hasPressure ? "fountain" : "ballpoint");
  const radiusFor = (p) => {
    if (isHighlighter) {
      const tiltMag = Math.max(0, Math.min(90, p.t ?? 0));
      return baseR * (1 + (tiltMag / 90) * 0.35);
    }
    const pressure = Math.max(0.02, Math.min(1.0, p.p !== undefined ? p.p : 0.65));
    if (hasPressure && penStyle === "fountain") {
      // Expressive fountain-pen curve with solid floor so light strokes stay 100% opaque
      return baseR * (0.55 + Math.pow(pressure, 0.78) * 0.90);
    }
    if (penStyle === "ballpoint") {
      return baseR * (0.68 + pressure * 0.42);
    }
    return baseR * (0.78 + pressure * 0.30);
  };

  if (n === 1) {
    const r = radiusFor(rawPts[0]);
    return new Float32Array([rawPts[0].x, rawPts[0].y, r, rawPts[0].x, rawPts[0].y, r]);
  }

  // Straight line or 2-point stroke: single exact vector segment
  if (n === 2) {
    return new Float32Array([
      rawPts[0].x, rawPts[0].y, radiusFor(rawPts[0]),
      rawPts[1].x, rawPts[1].y, radiusFor(rawPts[1]),
    ]);
  }

  // Use raw, unaltered stroke points (non-destructive render-time tessellation only)
  const pts = rawPts;

  const sampled = [];
  const pushPt = (x, y, r) => sampled.push(x, y, r);

  // First half-segment: from P0 to midpoint(P0, P1)
  const m0x = (pts[0].x + pts[1].x) * 0.5;
  const m0y = (pts[0].y + pts[1].y) * 0.5;
  const r0 = radiusFor(pts[0]);
  const r1 = radiusFor(pts[1]);
  pushPt(pts[0].x, pts[0].y, r0);
  pushPt(m0x, m0y, (r0 + r1) * 0.5);

  // Quadratic B-Spline spans: mid(P[i-1], P[i]) -> ctrl P[i] -> mid(P[i], P[i+1])
  for (let i = 1; i < pts.length - 1; i++) {
    const prev = pts[i - 1];
    const ctrl = pts[i];
    const next = pts[i + 1];

    const ax = (prev.x + ctrl.x) * 0.5;
    const ay = (prev.y + ctrl.y) * 0.5;
    const ar = (radiusFor(prev) + radiusFor(ctrl)) * 0.5;

    const bx = ctrl.x;
    const by = ctrl.y;
    const br = radiusFor(ctrl);

    const cx = (ctrl.x + next.x) * 0.5;
    const cy = (ctrl.y + next.y) * 0.5;
    const cr = (radiusFor(ctrl) + radiusFor(next)) * 0.5;

    const chord = Math.hypot(cx - ax, cy - ay);
    const steps = chord < 1.2 ? 1 : Math.min(8, Math.max(3, Math.ceil(chord / 2.2)));

    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      pushPt(
        quadBezier(ax, bx, cx, t),
        quadBezier(ay, by, cy, t),
        quadBezier(ar, br, cr, t)
      );
    }
  }

  // Final half-segment: from last midpoint to P[last]
  const last = pts[pts.length - 1];
  pushPt(last.x, last.y, radiusFor(last));

  const count = sampled.length / 3 - 1;
  const out = new Float32Array(count * 6);
  for (let i = 0; i < count; i++) {
    const a = i * 3;
    const b = (i + 1) * 3;
    const o = i * 6;
    out[o] = sampled[a];
    out[o + 1] = sampled[a + 1];
    out[o + 2] = sampled[a + 2];
    out[o + 3] = sampled[b];
    out[o + 4] = sampled[b + 1];
    out[o + 5] = sampled[b + 2];
  }
  return out;
}

export function computeStrokeBounds(stroke) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const pad = stroke.width * 0.7 + 2;
  for (const p of stroke.points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX: minX - pad, minY: minY - pad, maxX: maxX + pad, maxY: maxY + pad };
}

function distToSegmentSq(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const denom = abx * abx + aby * aby;
  const t = denom > 1e-6 ? Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / denom)) : 0;
  const dx = px - (ax + abx * t);
  const dy = py - (ay + aby * t);
  return dx * dx + dy * dy;
}

export function hitTestStroke(stroke, lx, ly, eraserRadius) {
  const b = stroke.bounds || (stroke.bounds = computeStrokeBounds(stroke));
  if (
    lx < b.minX - eraserRadius ||
    lx > b.maxX + eraserRadius ||
    ly < b.minY - eraserRadius ||
    ly > b.maxY + eraserRadius
  ) {
    return false;
  }
  const thresh = eraserRadius + stroke.width * 0.55;
  const threshSq = thresh * thresh;
  const pts = stroke.points;
  if (pts.length === 1) {
    const dx = lx - pts[0].x;
    const dy = ly - pts[0].y;
    return dx * dx + dy * dy <= threshSq;
  }
  for (let i = 0; i < pts.length - 1; i++) {
    if (distToSegmentSq(lx, ly, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y) <= threshSq) {
      return true;
    }
  }
  return false;
}

const STORAGE_PREFIX = "provas-gpu-drawings-v1::";

export function loadPersistedStrokes(docKey) {
  if (!docKey) return new Map();
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + docKey);
    if (!raw) return new Map();
    const parsed = JSON.parse(raw);
    const map = new Map();
    if (Array.isArray(parsed)) {
      for (const s of parsed) {
        if (!s || !s.pageNum || !Array.isArray(s.points) || s.points.length === 0) continue;
        if (s.tool !== "highlighter") {
          s.opacity = 1.0;
          if ((s.color || "").toLowerCase() === "#111827") s.color = "#000000";
        }
        s.rgb = hexToRgbNorm(s.color);
        s.bounds = computeStrokeBounds(s);
        if (!map.has(s.pageNum)) map.set(s.pageNum, []);
        map.get(s.pageNum).push(s);
      }
    }
    return map;
  } catch {
    return new Map();
  }
}

export function savePersistedStrokes(docKey, strokesByPage) {
  if (!docKey) return;
  try {
    const flat = [];
    for (const list of strokesByPage.values()) {
      for (const s of list) {
        flat.push({
          id: s.id,
          pageNum: s.pageNum,
          tool: s.tool,
          color: s.color,
          width: s.width,
          opacity: s.tool === "highlighter" ? (s.opacity ?? 0.44) : 1.0,
          penStyle: s.penStyle,
          hasPressure: s.hasPressure || undefined,
          points: s.points.map((p) => {
            const pt = {
              x: Math.round(p.x * 100) / 100,
              y: Math.round(p.y * 100) / 100,
              p: Math.round((p.p ?? 0.6) * 1000) / 1000,
            };
            if (p.t) pt.t = Math.round(p.t);
            return pt;
          }),
        });
      }
    }
    if (flat.length === 0) {
      localStorage.removeItem(STORAGE_PREFIX + docKey);
    } else {
      localStorage.setItem(STORAGE_PREFIX + docKey, JSON.stringify(flat));
    }
  } catch {}
}
