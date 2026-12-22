# Shopify Editions Fall '26 — Recovered Runtime Technical Analysis

**Source Archive:** `D:\CODES\Portfolio\mmmm.zip`  
**Research Extraction Directory:** `C:\Users\LENOVO\.gemini\antigravity\brain\9d1bb1d3-28a9-4aab-a6be-cddfe3530fbf\scratch\shopify-runtime`  
**Status:** Read-only analysis complete — **no portfolio code modified, no packages installed.**

---

## Archive Inventory

Total recovered files: **157**

| Extension | Count | Notes |
| --- | ---: | --- |
| `.js` | 122 | Compiled ESM Vite/Oxygen bundles (`cdn.shopify.com/oxygen-v2/.../assets/`) |
| `.html` | 13 | SSR HTML + `graph-data.html` (346 KB JSON payload) |
| `.txt` | 8 | Text metadata |
| `.min` | 3 | Minified vendor assets |
| `.woff2` | 3 | Variable fonts |
| `.wgsl` | 3 | **Native WebGPU shaders** (`edges`, `fade`, `nodes`) |
| `.png` | 2 | Raster icons/thumbnails |
| `.svg` | 1 | Vector asset |
| `.css` | 1 | `tailwind-CUS-gXuJ.css` (174 KB) |
| `.json` | 1 | Manifest/config JSON |

---

## 1. Original Rendering Architecture

Shopify Editions Fall '26 does **NOT** use Three.js, React Three Fiber, or WebGL. It is a **custom-built, zero-3D-library WebGPU 2D-projected graph & frame compositor** with automatic fallback to `canvas2d`:

```text
graph-data.html (JSON v2)
        │
        ▼
getExponentialGraphPayload-SVHUn78w.js
        │  (builds nodes[], concepts[], edges[], relatedById, productAreaMatchesById)
        ▼
HeroGraph-BGFLEzuQ.js  ──►  ExponentialGraph--j70YZ5W.js
        │
        ▼
controller-CFLtX9Ss.js (state, hover, focus, pan, scroll sync)
        │
        ├──► heroMediaFlight-Ns5y62fO.js + journey-B8CyvxC_.js  (scroll-driven interpolation)
        │
        ├──► renderer-ObA0-sKL.js  (packs Float32Array node & edge buffers)
        │         │
        │         ├──► WebGPU backend (surface-myOAtwnz.js + viewport-BKeGopHj.js)
        │         │         ├── nodes-Bn_GbK6F.wgsl
        │         │         ├── edges-D3622bAh.wgsl
        │         │         └── fade-B68uA3tH.wgsl
        │         │
        │         └──► Canvas2D fallback (BackendSlot in viewport-BKeGopHj.js)
        │
        └──► GraphLabels-ChZjhlUn.js  (DOM overlay labels positioned via label-geometry)
```

---

## 2. Module Dependency Map (Verified Key Files)

| File | Size | Actual Responsibility |
| --- | ---: | --- |
| `controller-CFLtX9Ss.js` | 51.1 KB | Orchestrates graph state, pointer/wheel events, highlight state, and frame submission |
| `build-section-frame-D13SNIDg.js` | 47.5 KB | Builds section framing geometry, scroll lead/runway math, and docking positions |
| `frame-Bj0ZwqyC.js` | 40.9 KB | Virtual DOM / Remix frame patching engine (`data-rmx-preserve-dom`) — **not** the graph renderer |
| `HeroGraph-BGFLEzuQ.js` | 31.3 KB | Lazy-loads `ExponentialGraph` and wires hero graph bootstrapping |
| `renderer-ObA0-sKL.js` | 28.9 KB | Graph renderer coordinating edge (`edges-ZSe9aC0k.js`), node (`nodes-CIDxvDr7.js`), and thumbnail drawing |
| `ExponentialGraph--j70YZ5W.js` | 24.8 KB | Top-level interactive graph component shell |
| `GraphLabels-ChZjhlUn.js` | 10.6 KB | DOM-layer labels with collision avoidance (`label-geometry-bLZ-6wUC.js`) |
| `heroMediaFlight-Ns5y62fO.js` | 7.5 KB | Continuous scroll-to-section flight sampling, colour mixing between section tones, and anchor mapping |
| `viewport-BKeGopHj.js` | 2.9 KB | `BackendSlot` (auto WebGPU → Canvas2D fallback) and WebGPU uniform viewport manager (`W`) |
| `getExponentialGraphPayload-SVHUn78w.js` | 1.9 KB | Transforms raw `graph-data.html` into renderable payload |
| `surface-myOAtwnz.js` | 1.3 KB | `navigator.gpu.requestAdapter()` / `requestDevice()` + HDR (`rgba16float` / `extended` toneMapping) + device-lost handling |
| `shader-7sCtY4bJ.js` | 1.0 KB | Fetches `.wgsl` files, compiles shader modules, checks compilation errors, premultiplied blend states |
| `journey-B8CyvxC_.js` | 0.7 KB | Normalized scroll-journey curve math (`unfold`, `reveal`, `pan`, `isolate`, `context`, `colour`) |
| `frame-D9XWMqrL.js` | 0.55 KB | Binary layout constants (`N = 16` floats/node, `E = 20` floats/edge, shape enum `{circle:0, square:1, ring:2, image:3}`) |

---

## 3. Actual Graphics Technology

- **Primary Backend:** Native **WebGPU** (`navigator.gpu`) created in `surface-myOAtwnz.js`:
  - Color space: `display-p3`
  - Alpha mode: `premultiplied`
  - Optional HDR path: checks `matchMedia("(dynamic-range: high)")`, uses `rgba16float` + `toneMapping: { mode: "extended" }`
  - Blend modes in `shader-7sCtY4bJ.js`: premultiplied alpha (`one` / `one-minus-src-alpha`)
- **Fallback Backend:** **`canvas2d`** managed automatically by `BackendSlot` in `viewport-BKeGopHj.js` if `navigator.gpu` is missing, adapter/device acquisition fails, or device is lost.
- **No Three.js / WebGL** anywhere in the recovered runtime.
- **Why it feels crisp and "3D":** High-DPI instanced quads in screen space with subpixel anti-aliasing (`dpdx`/`dpdy`), smooth shape morphing (`circle → rounded square → square → ring → image thumbnail`), depth-faded colour blending, and scroll-synchronized camera pan/scale/docking.

---

## 4. Camera, Movement & Scroll Synchronization (`journey-B8CyvxC_.js` + `heroMediaFlight-Ns5y62fO.js`)

The entire experience is driven by one shared normalized journey object computed per scroll position `scrollY`:

From `journey-B8CyvxC_.js` (`J(scrollY, fromBottom, toTop, viewportH)`):
```text
start    = fromBottom - viewportH * 0.55
end      = max(start + 1, toTop - viewportH * 0.40)
progress = clamp((scrollY - start) / (end - start), 0, 1)

unfold   = range(progress, 0.00, 0.30)       // unfolds outgoing section graph
reveal   = smoothstep(0.02, 0.08, progress)  // brings connecting graph up
pan      = cubicInOut(progress)              // pans camera target between section anchors
isolate  = smoothstep(0.50, 1.00, progress)  // isolates incoming section nodes
context  = reveal * (1 - isolate)            // temporary context node visibility
colour   = smoothstep(0.11, 0.63, progress)  // drives section colour blend
```

From `heroMediaFlight-Ns5y62fO.js`:
- **Colour Blending (`lt` & `ht`):** Smoothly interpolates RGB section tones across transitions (`[from → colour → to]`) as the user scrolls past section boundaries — matching the inline `@property --f26-page-fill-0..10` + `color-mix()` CSS rule in `expo.html`.
- **Responsive Breakpoint (`L = 940`):** Desktop (`width >= 940px`) docks the graph anchor rail at `x: 99, y: height / 2`; mobile uses `x: 84, y: height * 0.6`.
- **Scroll Smoothing:** Uses Lenis (`data-lenis-prevent`) on the real page rather than a fixed virtual scroll hijack.

---

## 5. Shader & Geometry Architecture (`.wgsl`)

1. **`nodes-Bn_GbK6F.wgsl` (6.6 KB)**
   - Renders instanced quads (6 vertices per node) using a `texture_2d_array<f32>` atlas for image thumbnails (`textureSampleLevel` with explicit LOD `0.0`).
   - Supports **4 shapes** (`0`: circle, `1`: square, `2`: ring, `3`: aspect-fitted image thumbnail) plus smooth intermediate corner rounding between circle and square (`0 < shape < 1`).
   - Uses `dpdx`/`dpdy` **before branching** for razor-sharp subpixel anti-aliased edges and a `1.5px` thumbnail hover outline tinted toward Display P3 mark color.
2. **`edges-D3622bAh.wgsl` (4.5 KB)**
   - Instanced screen-space oriented quads with **independent `startHalf` / `endHalf` widths**, per-edge RGBA linear gradient (`startColor → endColor`), clip-rect discarding, and analytic pixel coverage.
3. **`fade-B68uA3tH.wgsl` (0.45 KB)**
   - Single full-screen triangle that scales existing framebuffer alpha by a blend constant (for smooth trail/fade compositing).

---

## 6. Typography & Label Placement (`GraphLabels-ChZjhlUn.js`)

- Labels are **NOT** drawn inside WebGPU textures.
- They are real **accessible DOM elements** overlaid above the canvas, positioned using `label-geometry-bLZ-6wUC.js` (`side: "left" | "right" | "above"`), with automatic collision displacement and crisp native font rendering + superscript node counts.

---

## 7. Data Model (`graph-data.html` + `getExponentialGraphPayload-SVHUn78w.js`)

Raw `graph-data.html` schema (`schemaVersion: 2`):
- **Node types:** `section`, `update` (with optional `weight`), `outcome`, `theme`, `persona`.
- **Edge types:** `contains` (section → update), plus derived `related_to` pairs computed between high-weight (`>= 4`) updates that share product areas.
- **Payload shape** returned by `getExponentialGraphPayload`:
  ```ts
  {
    nodes: Array<{ id, role: 'section'|'update', label, handle, primarySectionId?, shape: 'square'|'circle'|'image', thumbnailUrl?, weight? }>,
    concepts: Array<{ id, role: 'outcome'|'theme'|'persona', label, handle, shape: 'ring' }>,
    edges: Array<{ source, target, type: 'contains'|'related_to' }>,
    relatedById: Record<string, string[]>,
    productAreaMatchesById: Record<string, unknown[]>
  }
  ```

---

## 8. Recommended Porting Approach for MR TECHNIQUES (For Approval)

| Component | Recommendation | Why |
| --- | --- | --- |
| **Raw Shopify JS/CSS bundles** | **Do NOT copy/ship** | Copyrighted compiled bundles referencing Shopify CDN & branding |
| **WebGPU WGSL shader approach** | **Adapt optionally** (or use crisp **Canvas2D** first, WebGPU upgrade later) | Shopify itself ships a full **`canvas2d` fallback** (`BackendSlot`) because not all browsers support WebGPU |
| **DOM Labels (`GraphLabels` pattern)** | **Adopt immediately** | Real DOM labels are sharper, accessible, clickable, and match your `Cinzel` / `Cormorant Garamond` / `Fira Code` fonts |
| **Journey Curve Math (`journey-B8CyvxC_.js`)** | **Re-implement cleanly in TypeScript** | Tiny (~15 lines), pure math (`unfold`, `reveal`, `pan`, `isolate`, `context`, `colour`) — gives the **exact** signature scroll choreography |
| **Section Colour Mixing (`lt` / `ht`)** | **Re-implement cleanly** | Smoothly blends section background/accent tints across projects as you scroll |
| **CMS Graph Payload** | **Map directly from `SoftwareCmsDocument`** | `categories → section` (square), `projects → update` (image/circle), `tags/tech → concept` (ring), auto-derived `related_to` links |

### Suggested Clean Next Step (Awaiting Your Approval)
Approve whether you want us to replace the Three.js `ExpoWorld` with a **faithful clean-room port of Shopify's actual architecture** — **packed Canvas2D/WebGPU-ready graph + `journey` scroll-choreography math (`unfold → reveal → pan → isolate → colour`) + sharp DOM label overlays + smooth section colour mixing** — powered 100% by your existing `/admin` CMS data.
