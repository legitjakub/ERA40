# ERA40 — Creative tools & inspiration library

**Purpose:** give Claude Code and Codex a curated set of places to study real web design, motion patterns, React/GSAP examples and WebGL techniques. This is a research index, not an instruction to install tools or change the production stack.

**Last link and product-page check:** 27 December 2026. Catalogues, features, MCP endpoints and access plans can change; re-check the provider's current page before relying on them.

## 1. The current ERA40 stack — start here

Verified against `web/package.json` and the implementation:

| Area | Currently used |
|---|---|
| App | Next.js 16.4.6 App Router |
| UI | React 19.3.0, TypeScript 5 |
| Motion | GSAP 3.15.1, ScrollTrigger, @gsap/react 2.1.2 |
| Smooth scroll | Lenis 1.3.27 — desktop with fine pointer only; mobile keeps native scrolling |
| Graphics | Custom WebGL2 + GLSL shaders, SVG, Canvas |
| Transitions | CSS, Web Animations API and GSAP |
| Styling | CSS Modules, project CSS tokens, Roboto Flex Variable |
| Media | Native HTML video and responsive image assets |
| QA | Playwright / @playwright/test |

Useful implementation entry points:
- `web/package.json` — the installed dependencies and versions.
- `web/src/lib/gsap/setup.ts` — GSAP registration and deferred ScrollTrigger loading.
- `web/src/lib/gl/core.ts` and `web/src/lib/gl/relief.ts` — the custom WebGL2 foundation and Europe relief scene.
- `web/src/components/layout/SmoothScroll.tsx` — desktop Lenis integration and native-scroll/reduced-motion behaviour.
- `web/src/components/transitions/RouteTransition.tsx` — native Web Animations API transition choreography.
- `web/src/styles/tokens.css` — visual, type, layout and motion tokens.

**Not currently part of the production stack:** Three.js, React Three Fiber, Framer Motion, Tailwind, Rive, Lottie, Webflow and Framer. They may be studied as references, but do not add them automatically. The existing map is custom WebGL2; do not replace it with a framework just because a reference uses one.

## 2. First-choice sources for React + GSAP techniques

These are the most directly relevant sources when the question is *how to build a particular interaction with our existing stack*.

### Built for Motion
- URL: https://www.builtformotion.online/collections/scrolltrigger-examples
- What it offers: a catalogue of working GSAP ScrollTrigger examples for React and Next.js, including pinning, scrubbing, snapping, batching, horizontal scroll and velocity-driven effects. The page currently lists 82 examples, with free and paid source access.
- Use it for: isolated motion patterns, responsive ScrollTrigger setups, component cleanup and practical code structure.
- ERA40 fit: **very high**. Compare the technique with our `useScene` lifecycle and existing ScrollTrigger setup before adapting it.
- Caution: inspect the license/access conditions for each code example. A preview is not permission to copy paid source.

### GSAP Demos
- URL: https://gsapdemos.com/
- What it offers: interactive examples and React + TypeScript components across GSAP plugin categories. The site currently advertises 49 downloadable demos and 14 plugin categories.
- Useful areas: ScrollTrigger, text animation, SVG drawing/morphing, MotionPath, Flip, Draggable and Observer.
- ERA40 fit: **very high** for learning a specific GSAP technique.
- Caution: this is a third-party learning resource, not the official GreenSock site. Some examples depend on Club GSAP plugins or paid access. Check our installed package and current license before proposing a plugin.

### Official GSAP documentation
- URL: https://gsap.com/docs/
- ScrollTrigger: https://gsap.com/docs/v3/Plugins/ScrollTrigger/
- Use as the source of truth for API behaviour, plugin availability, cleanup, matchMedia, pinning and scrub semantics. Prefer official docs over a third-party snippet when they disagree.

## 3. Visual design libraries and AI-assisted discovery

Use these to discover visual directions, section compositions, live previews and motion references. They are **reference-finding tools**, not automatic implementation tools.

### MotionSites.ai
- Official domain: https://www.motionsites.ai/
- MCP information: https://www.motionsites.ai/mcp
- Current MCP endpoint shown by the provider: https://studio.motionsites.ai/api/mcp
- What it offers: a searchable library of website and section design prompts; its MCP supports Claude, Claude Code, Cursor and Codex. The provider currently describes connection as free while access to all designs/prompts is plan-dependent.
- Use it for: finding alternative hero compositions, editorial sections, portfolio-like storytelling, backgrounds and visual directions.
- ERA40 fit: **high for ideation**, not proof of implementation quality.
- Caution: use the official .ai domain only. The provider explicitly says it is not affiliated with other similarly named sites. Preview first; do not fetch a paid prompt unless the account has access and Jakub has approved any purchase.

### Details.so
- URL: https://www.details.so/inspo
- MCP information: https://www.details.so/inspo?mcp=1
- Current MCP endpoint shown by the provider: https://api.details.so/mcp
- What it offers: curated website inspiration, individual design details, and a Vault of ready-to-use sections, components and transitions. The provider documents MCP support for Claude Code and other AI clients; MCP access requires an eligible paid plan.
- Use it for: close inspection of small details — transitions, buttons, section composition, typography and interaction states.
- ERA40 fit: **high for craft and detail**, especially when a full page is too broad a reference.
- Caution: distinguish free inspiration from paid Vault code. Do not copy a section wholesale.

### GetLayers
- URL: https://www.getlayers.ai/
- MCP information: https://www.getlayers.ai/mcp
- Current MCP endpoint shown by the provider: https://mcp.getlayers.ai/mcp
- What it offers: templates, sections, 3D scenes, backgrounds, gradients and AI design tools. The provider documents an MCP workflow for Claude Code, Claude app, Cursor and Codex.
- Use it for: exploring scene concepts, atmospheric backgrounds, 3D art direction and modular section ideas.
- ERA40 fit: **high for visual exploration**, selective for implementation.
- Caution: the provider currently requires a Full Stack Lifetime subscription for MCP. Its prompts may produce a standalone HTML file; treat that as a visual/technical reference and deliberately port the idea into our Next.js, React, TypeScript and CSS Modules architecture. Do not paste an entire generated page into production.

### Scrollhaus
- URL: https://scrollhaus.ai/
- MCP information: https://scrollhaus.ai/mcp/
- Current MCP endpoint shown by the provider: https://mcp.scrollhaus.ai/mcp
- What it offers: a searchable catalogue of website directions, website and 3D templates, UI components, backgrounds, effects and related resources; previews and build prompts can be retrieved through MCP.
- Use it for: comparing complete visual directions and locating specific motion/3D resources.
- ERA40 fit: **high for discovery**, not automatically compatible code.
- Caution: the provider documents Yearly/Lifetime access for MCP, with premium source protected and the MCP described as read-only. Check current eligibility and terms before connecting.

## 4. WebGL, GLSL and visual experiments

Use these when exploring a particular shader or spatial effect. The production implementation should remain custom WebGL2 unless a new framework is justified and approved.

### Codrops
- URL: https://tympanus.net/codrops/
- What it offers: detailed creative-coding tutorials, experiments and implementation breakdowns.
- Relevant ERA40 research already indexed in `SOURCE_INDEX.md` and `tutorials/implementation-notes/` includes:
  - SVG mask transitions on scroll with GSAP and ScrollTrigger.
  - Scroll-revealed WebGL galleries.
  - Cinematic 3D scroll experiences.
  - Scroll-driven 3D galleries using a Blender camera path.
  - Scroll-synchronized video / frame-sequence animation.
- Use it for: image displacement, masks, shader transitions, DOM/WebGL handoffs, camera choreography and scroll-controlled media.
- Caution: many tutorials use Three.js, OGL, Astro, Webflow or Barba. Extract the principle, then assess whether custom WebGL2 + GSAP is enough. A tutorial's stack is not a reason to add its dependencies.

### The Book of Shaders
- URL: https://thebookofshaders.com/
- What it offers: a step-by-step introduction to fragment shaders, shapes, patterns, noise, textures, image processing, simulation and 3D shading.
- Use it for: understanding shader logic and creating original GLSL effects instead of collecting unexplained snippets.
- ERA40 fit: **high for learning**, not a ready-made website library.

### Shadertoy
- URL: https://www.shadertoy.com/
- What it offers: a large community gallery of real-time GLSL shader experiments.
- Use it for: visual research into particles, fields, noise, ripples, atmosphere, generative textures and abstract transitions.
- ERA40 fit: **high for inspiration**, variable for production.
- Caution: a visible shader is not automatically licensed for reuse. Check the author and license; check performance, mobile GPU cost and GLSL/WebGL version before porting. Treat complex ray-marched scenes as experiments, not default production solutions.

## 5. Award galleries and UX reference sources

These help find complete experiences and compare the quality bar. Always open the actual project when possible; a thumbnail or award badge does not prove that the experience is still live.

| Source | Best use for ERA40 |
|---|---|
| https://www.awwwards.com/ | Awarded live websites, interaction and motion craft; separate live sites from case studies and archived entries. |
| https://thefwa.com/ | Experimental digital experiences, immersive storytelling and unusual interaction concepts. |
| https://www.cssdesignawards.com/ | Visual craft, animation, interaction and technical presentation. |
| https://www.mobbin.com/ | Mobile interface patterns, navigation, responsive behaviour and interaction states. |
| https://pageflows.com/ | Real product flows and step-by-step UX patterns; useful for forms, navigation and user journeys, less for cinematic art direction. |

## 6. How Claude should use these sources

For each new research or creative-direction task:

1. **Start from the story, not the effect.** State which ERA40 chapter, audience need or narrative transition the reference should improve.
2. **Choose the right source.**
   - Existing GSAP/React implementation pattern → Built for Motion, GSAP Demos, official GSAP docs.
   - Whole-page visual direction or section discovery → MotionSites, Details, GetLayers, Scrollhaus, Awwwards, FWA or CSSDA.
   - Shader / WebGL idea → Codrops, The Book of Shaders, Shadertoy and official WebGL/MDN documentation.
   - Mobile UX → Mobbin and Page Flows, then test the actual reference at a narrow viewport.
3. **Inspect, do not just collect.** Open the live page or demo. Check the opening, at least one middle state, the ending, scroll behaviour, interaction and mobile behaviour. Capture screenshots when the reference is useful.
4. **Separate evidence from inference.** Record what was actually observed. Mark inferred implementation details as hypotheses. Do not claim a site uses GSAP, WebGL or Three.js based only on its visual appearance.
5. **Translate the principle into ERA40.** Explain the narrative purpose, proposed choreography, desktop and mobile behaviour, reduced-motion alternative, keyboard/accessibility implications, performance risks and fit with our existing stack.
6. **Record durable learning.** Follow `workflows/reference-analysis.md`; save a concise analysis under `references/reference-analysis/` and update `references/reference-library.md` plus `SOURCE_INDEX.md` where appropriate.

A useful reference analysis should answer: **what happens, what triggers it, how the visitor controls it, what changes on mobile, what is technically evidenced, what we can learn, and what we must not copy.**

## 7. MCP, subscriptions and code-use rules

- The MCP URLs above are provider endpoints, **not connections already installed in this repository or in Claude**.
- Do not install/connect an MCP server, authorize an account, create an API key, start a paid trial or buy a subscription without Jakub's explicit approval.
- Never put MCP keys, bearer tokens, cookies or account credentials in Git, project docs, prompts or screenshots.
- Use free public previews and official documentation first. If paid access would materially help, explain the concrete benefit and cost/plan requirement before asking.
- Check each source's licence and terms before reusing code, images, videos, fonts, prompts or 3D assets. A public preview is not a reuse licence.
- Do not copy a competitor's full design, identity, layout or proprietary source. Reconstruct the underlying interaction principle as an original ERA40 solution.
- Do not add a dependency just because a reference uses it. First test whether the same outcome can be achieved with the current stack.

## 8. Current project-phase boundary

ERA40 is currently in the **research, reference analysis, creative-direction, motion-storyboard and technology-recommendation phase**. This document does not authorize production implementation, dependency changes, new 3D frameworks, paid services or deployment. Present a reasoned recommendation and wait for Jakub's choice/approval before moving from research into design or development.
