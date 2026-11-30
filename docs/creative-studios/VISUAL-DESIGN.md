# HalDo Living Studios — Visual and Interaction Design

## Creative direction

A cinematic, premium, realistic production environment: deep charcoal surfaces, controlled cyan/blue and violet lighting, restrained gold accents, legible typography, and realistic human/robot characters. The interface must remain a usable professional application rather than a decorative game scene.

## Music Studio visual zones

1. **Main stage:** vocal booth, musicians and instrument stations.
2. **Producer control room:** large mixer, meters, speakers, monitor displays.
3. **Composer area:** piano, score, MIDI keyboard and arrangement screen.
4. **AI assistant station:** HalDo avatar with task status and voice/text controls.
5. **DAW workspace:** always-accessible timeline, track headers, transport and mixer.

During song generation, show the selected singer/ensemble performing only when the generation job is active. Show instrument performers according to the actual generated/assigned parts. Show the producer at the console during mixing/mastering. Clicking a character opens the relevant track, settings, or task details.

## Video Studio visual zones

1. **Director stage:** director, storyboard wall and shot monitor.
2. **Virtual set:** actors and generated scene preview.
3. **Camera area:** camera operator, rig, framing and lens controls.
4. **Post-production suite:** editor at multitrack timeline and color-grading displays.
5. **AI assistant station:** HalDo avatar, generation queue and scene status.

During video generation, show the active scene and the current job state. During editing, show timeline and preview as primary surfaces. During rendering, show render progress, output settings, and errors.

## Character design rules

- Human performers should look diverse and credible without stereotyping cultural groups.
- Wardrobe and instruments should fit the selected production context and be reviewed for cultural accuracy.
- Android/cyborg characters should be visibly synthetic, with consistent HalDo visual identity.
- Preserve the recognizable source logo as a separate emblem; never morph the source file itself.
- Avoid uncanny facial motion, exaggerated gestures, random lip movement, and false task indicators.
- Provide idle, listening, speaking, performing, waiting, success, and error animation states.

## Interaction and responsive layout

- Desktop: full production room plus dense DAW/NLE controls.
- Tablet: split workspace with collapsible stage and tool panels.
- Phone: compact timeline, simplified controls, touch-friendly transport, optional character mini-view.
- Stage can be hidden or reduced to maximize editing area.
- Respect prefers-reduced-motion and an in-app motion setting.
- Keep critical controls accessible without relying on 3D interaction.
- Include static fallback when WebGL/WebGPU, memory, or device performance is insufficient.

## Visual asset status

The SVG files in `assets/` are lightweight design-direction illustrations, not photorealistic final character renders. Final realistic avatar/crew assets require a separate approved asset pipeline, model licensing, rigging, optimization, and device testing.
