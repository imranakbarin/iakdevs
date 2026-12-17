# Art direction — The First Crown

**Status: Proposed visual brief, no art generated or benchmarked.** Aim for a handcrafted miniature medieval world with the strategic clarity of a premium board game. Beautiful without looking like a generic fantasy dashboard. Art should reinforce strategic decisions, not conceal them.

## 1. Visual language

- Isometric / orthographic 2.5D perspective with miniature stone castles, timber houses, fields, pine forests, rivers and mountains. Soft stylized materials, warm sun, believable shadows, slight atmospheric depth. Avoid excessive bloom, saturated neon, photorealism or heavy postprocessing.
- Readable hex boundaries remain visible at strategic zoom. Organic terrain can soften geometry but cannot misrepresent passable routes or cell ownership. Every occupied hex has a clear unit and ownership marker.
- Palette: ocean slate #244653, earth #A59A76, grass #769273, stone #888B86, parchment #E9DCC1, brass #C5A368. UI neutral surfaces charcoal #202A2D and ivory #F2EBDC; actual contrast measured, not assumed. Faction hue is secondary to icon/pattern.
- Visual hierarchy: selected territory > enemy threat / objective > route > unit > terrain detail > decorative animation. Strategic overlays override ambience. No flashing or flickering borders.

## 2. Faction identity (cosmetic in pilot)

| Faction | Motif | Palette accent | Architectural personality |
|---|---|---|---|
| Verdant | Oak leaf | Moss green | Living courtyards, timber and gardens |
| Ironhold | Hammer | Ochre | Heavy stone, angular towers |
| Ember | Flame | Terracotta | Red roofs, banners and warm masonry |
| Tidehaven | Wave | Blue | Coastal trade architecture, teal roofs |
| Mystfall | Star | Violet | Observatories, intricate towers |
| Nomads | Compass | Sand | Tents, light structures and mobile motifs |

No faction ability conveyed by appearance alone; pilot rules symmetric. Shapes, icons, text and patterns identify ownership even without color. All factions must have equally clear silhouettes and selection feedback.

## 3. Camera and world scales

| Scale | Show | Hide / simplify |
|---|---|---|
| Strategic overview | All hexes, ownership, capital, objectives, army counts, supply | Individual villagers and tiny props |
| Regional | Buildings, route, formation badge, terrain detail | Offscreen animation and distant props |
| Close | Miniature building detail, units, ambience and replay | Nonessential overlay clutter |

Default is strategic overview with camera fit to board. Smooth zoom toward cursor or selection, constrained pan and optional bounded rotation; reset camera always available. Keep orientation indicator and map bounds. No camera motion required for a decision. Preserve board orientation and selected hex when switching 2D/3D. Avoid full free-flight camera in MVP.

## 4. Representative vertical slice

Build exactly one polished scene before mass asset production: one capital, three terrain types (plains/forest/mountain), three unit silhouettes (infantry, cavalry, archer), one fort, one objective, selected/hover states, supply line and route arrow, ownership transfer and battle outcome animation. Use modular buildings, shared materials and reusable terrain meshes. Show same snapshot in 2D fallback. Do not build all six detailed civilizations before confirming art pipeline and FPS.

Asset checklist: human-scale proportions, consistent footprint/grid origin, shared coordinate orientation, no Z-fighting, shadow behavior, LOD variants, texture color space, clean UVs, animation loop seams, collision/picking proxy, thumbnail and source/license. Export optimized glTF/GLB, compressed textures (KTX2/Basis where supported), mesh compression only if measured worth decoder cost. Keep source art separate from web bundle. Do not include unlicensed marketplace assets or copyrighted game textures. Record author, source, license, attribution and modification for every asset.

## 5. Animation and audio

Ambient loops: water flow, flag motion, subtle tree movement, occasional birds and tiny villagers. Prefer procedural lightweight loops/instancing. Stop offscreen animation; reduced motion disables loops and camera transitions. World event animations are presentation only; skip/fast-forward and never wait to access strategy controls. Army movement interpolates between authoritative positions; preview route is visually distinct and never appears as committed movement. Battle replay shows readable formation, counters, losses and final ownership with explanatory text. No gore.

Audio: quiet ambient soundscape, restrained music, short selection and victory cues. Separate mute/volume controls, no autoplay before user gesture, no gameplay info only in audio. Prefer licensed/original sounds. Audio off by default or explicit first-session choice.

## 6. Rendering and resource budgets (proposed)

Reference devices to name at G4: one integrated-GPU desktop/laptop, one midrange mobile, plus user team hardware. Measure on actual devices, not just simulated throttling.

| Metric | Budget / gate |
|---|---|
| Initial compressed app + necessary board assets | <=5 MB; 2D interaction path target <=1.5 MB |
| Time to interactive board | <=3 s at defined 20 Mbps, 50 ms RTT, cold cache on reference desktop; record actual |
| Desktop frame time | target p95 <=16.7 ms in steady representative scene (60 FPS goal) |
| Mobile frame time | target p95 <=33.3 ms (30 FPS goal) |
| Visible geometry | initial target <=150k triangles desktop, <=60k low/mobile |
| Draw calls | initial target <=120 desktop, <=60 low/mobile |
| Texture residency | target <=128 MB desktop, <=64 MB low/mobile, measure estimate |
| Main-thread stalls | avoid >50 ms tasks during planning; heavy simulation in worker |

Use instancing, frustum culling, distance LOD, shared texture atlas/materials, selective shadows, dynamic resolution and capped pixel ratio. Lazy-load regional and high-quality assets; no dependency on third-party CDN. Quality modes low/medium/high; automatic downgrade with manual override. When WebGL context fails or hardware unsupported, switch to fully functional 2D map. Do not make WebGPU mandatory. Graphics layer replaceable, all game state renderer-agnostic.

## 7. Art acceptance and future visual work

Capture visual regression at desktop and mobile viewports, all faction markers, selected/disabled/contested states, light/dark themes, low/high graphics and reduced motion. Fixed seed/time for snapshots; use tolerances for nondeterministic GPU output. Test resizing, touch, keyboard, asset load errors, repeated mount/dispose, memory growth after ten replays and context loss. All actionable cells have accessible DOM alternative. G4 requires no serious overlap/occlusion, clear route and ownership, stable animation, measured budgets or explicitly approved exceptions. Future: richer weather, evolving city models, cinematic replays, seasonal packs, WebGPU adapter and tabletop experimental mode only after MVP.
