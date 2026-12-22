# Sprite sheet prompt for an image AI

This folder is the hand-off between Grib the app and whoever draws the final art.
Copy the block below into an image-capable AI (one that can output PNGs with
transparency), together with the acceptance checklist at the bottom of the prompt.

**How to use it**

1. Copy everything between the `--- PROMPT START ---` and `--- PROMPT END ---` markers.
2. If your AI accepts reference images, attach the placeholder sheets from
   `pets/grib/sprites/` (they show the exact grids, poses and anchor point). The prompt
   tells the AI to use them for layout only and redraw the character properly.
3. Ask for the P0 sheets first (`idle`, `move_side`, `move_front`, `move_back`,
   `dance_1`, `wave`, `drag`, `snack_eat`). Once `idle` looks right, feed it back as the
   style reference for the remaining sheets so the character stays on-model.
4. Save each sheet over the matching file in `pets/grib/sprites/<name>.png` (same file
   names as the table below).
5. Run the validator:

   ```powershell
   npm.cmd run validate:pet
   ```

   It checks dimensions, grid layout, transparency, padding, character height, frame
   counts and scale consistency, and tells you exactly which frame needs fixing.
6. If the AI delivers a different frame count for a sheet (for example 8 frames of
   `dance_1` instead of 12), update `frames` / `columns` for that animation in
   `pets/grib/pet.json` and validate again. Keep the animation names as they are.
7. Optional: once the final sheets are in, delete `"placeholder": true` from
   `pets/grib/pet.json` so the console and manifest stop calling it placeholder art.
   If the new art puts the head or body somewhere noticeably different, adjust
   `hitAreas` (`head` = pats, anything else = pokes) and `bodyBounds` in `pet.json`.

The app draws all effects itself (floating hearts, sparkles, notes, crumbs, Zzz, dust),
so none of those belong on the sheets.

---

--- PROMPT START ---

# Task: draw the final sprite sheets for "Grib", a tiny chaotic desktop gremlin

You are the character artist for a Windows desktop pet. Produce a complete set of
2D animation sprite sheets as transparent PNGs, following the technical contract
exactly. The app already works with placeholder art; your sheets replace it 1:1.

If reference images are attached (current placeholder sheets or a character
turnaround), use them only for grid layout, pose timing and the feet anchor point.
Redraw the character in a polished, charming anime-chibi style; do not trace or copy
the flat vector placeholder look.

## 1. Character: Grib

Grib is a tiny, feral-but-adorable anime gremlin (imp / oni-goblin energy): about
two heads tall, all head and tummy, zero chill.

- **Silhouette**: one oversized round head that merges straight into a pear-shaped
  body (no neck), stubby arms, short oval feet, two short curved horns, and a long
  thick tail with a spiky tuft at the tip.
- **Proportions (chibi)**: the head is roughly 40-45% of the total height. Wide,
  soft pear body with a cream belly patch. Arms are short and rounded ending in
  three-fingered hands with small bone claws. Feet are small horizontal ovals with
  two tiny bone toe-claws. The tail is as thick as an arm at its base and tapers
  toward the tuft.
- **Horns**: two short, slightly curved bone-colored horns on top of the head,
  pointing up and outward.
- **Face**: huge expressive chartreuse eyes with dark plum vertical-pupil slits,
  one big and one small bone highlight, and a thick dark upper lash line. Soft pink
  blush ovals on both cheeks. Wide mouths with small bone fangs and a coral tongue.
  Default resting expression: a mischievous closed-mouth fanged grin. Expressions
  range from happy squinty "closed arc" eyes to shocked wide eyes.
- **Tail tuft**: a spiky little leaf-shaped tuft at the tail tip, same chartreuse as
  the eyes. This is the character's signature accent.
- **Front view**: the tail comes out of the lower back and curls up on the viewer's
  right side of the body.
- **No clothes, no props** other than the cookie in the `snack_eat` animation.

### Color palette (use these exact hex values)

| Part | Color |
| --- | --- |
| Outline / ink (dark plum) | `#1b1025` |
| Body violet | `#4b2e63` |
| Body shade | `#352047` |
| Body highlight | `#6f4a89` |
| Belly patch (warm cream) | `#f4e6c5` |
| Eye iris + tail tuft (chartreuse) | `#d8ff4f` |
| Mouth interior | `#2a122b` |
| Tongue (coral) | `#ff6f7d` |
| Horns, claws, fangs, eye highlights (bone) | `#fff1d2` |
| Blush (pink) | `#ff7aa8` |
| Cookie (snack_eat only) | `#e6b45f`, chocolate chips `#5b2f28` |

### Art style

- Bold, clean, dark-plum ink outlines: outer contour about 5-6 px thick at this
  size, interior detail lines about 3-4 px. Rounded, lively linework.
- Flat cel shading: base color + one shade tone + one soft highlight. No gradients,
  no airbrush glow, no 3D render, no realism, no pixel art, no sketchy or rough
  pencil lines. Crisp, clean, professional game-sprite quality.
- Saturated, high-contrast colors that stay readable on both dark and light
  desktops. The chartreuse eyes and cream belly should pop against the plum body.
- Antialiased edges must blend into the dark ink outline (alpha), never into a white
  or colored matte. No halos, no fringing.
- The pet is displayed small: the app shows Grib at roughly 135 px tall by default
  (and as small as ~95 px). Readable silhouettes, big clear facial expressions and
  strong color blocking matter more than tiny details.
- Keep every sheet **on-model**: identical proportions, palette, line weight, horn
  shape, eye style, tail thickness and tuft shape in every frame and every sheet.
  Only poses and expressions change.

## 2. Technical contract (must be exact)

- **PNG**, RGBA, 8-bit per channel, sRGB, with a real alpha channel.
- **Background is fully transparent** (alpha 0). No background color, no
  checkerboard, no paper texture, no vignette.
- **One animation per image.** Each sheet is a full rectangular grid of cells,
  frames read left to right, then top to bottom.
- **Every cell is exactly 256 x 256 px.** Sheets are exactly
  `columns x 256` wide by `rows x 256` tall. No outer border, no gaps, no padding
  between cells, no grid lines, no labels or text anywhere on the image.
- **Feet anchor: (128, 224) in every single cell.** This is the point where Grib
  stands on the ground. Center the character horizontally on x = 128 and put the
  bottom of the feet at y = 224 (the ink outline may reach y = 228-230). Every pose
  in every frame pivots around this point: hopping, squashing, tilting and scaling
  all happen relative to the anchor.
- **24 px clear margin on every side of every cell.** No opaque or visible pixel may
  fall outside x = 24..232 or y = 24..232 inside a cell. That means the drawn
  character (including horns, raised hands, claws, tail and tuft) must fit inside a
  208 x 208 px safe area anchored at the feet. When arms are raised or the tail
  streams out, keep limbs slightly bent/tucked so they stay inside this box.
  Everything outside the character is fully transparent.
- **Size**: in `idle`, Grib's on-screen character height (top of horns to bottom of
  feet) is **180-200 px**, ideally 185-190 px, with body width around 120-140 px
  (plus arms and tail reaching to about 160-165 px total). Other animations stay
  within about 20% of that resting height, except `spawn` (grows from small),
  `land` / `pat` / `sleep` (squash slightly shorter) and jumping frames (slightly
  taller).
- **Grid limits**: at most 4 columns and 4 rows. All 16 grids below are full (no
  empty leftover cells).
- **No baked effects**: no ground, no floor line, no drop shadow or contact shadow,
  no motion blur, no speed lines, no dust clouds, no sparkles, no hearts, no music
  notes, no "Zzz", no speech bubbles, no UI, no watermark, no frame numbers, no text.
  The only exception is the cookie that Grib holds in `snack_eat`.
- **Facing**: front view unless noted. `move_side` must face **screen right**; the
  app mirrors it for leftward movement. Do not mirror any other animation.
- **Loops**: the last frame must flow naturally into frame 1 of the same sheet;
  never repeat frame 1 as the last frame.
- **One-shot animations** (`loop: false`): start on or near the neutral standing
  pose and end back on the neutral standing pose so they blend cleanly to and from
  `idle`.

### Layout landmarks for the neutral standing pose (`idle`)

These are approximate targets that keep Grib aligned with the app's click zones and
window bounds. Stay close to them in the standing poses:

- Center line: x = 128. Feet bottom: y ≈ 226-229 (anchor line y = 224).
- Horn tips: y ≈ 47-52; top of the bare head: y ≈ 64-68.
- Eyes: centers about (109, 126) and (147, 125), each roughly 26 px wide by 38 px
  tall (big eyes).
- Mouth center: about (128, 158), about 40 px wide.
- Belly patch: x ≈ 100-157, y ≈ 143-215.
- Body silhouette: x ≈ 79-177; hands hanging around (64, 192) and (192, 192).
- Feet: small ovals centered near (112, 218) and (144, 218).
- Tail: exits near (165, 199) and curls up on the viewer's right to a tuft around
  (190, 163).
- Overall idle drawing: about 177 px tall and 162 px wide.

## 3. Deliverables: 16 sheets

Produce them in this priority order, one image per animation.

- **P0 (required first)**: `idle`, `move_side`, `move_front`, `move_back`,
  `dance_1`, `wave`, `drag`, `snack_eat`
- **P1 (then these)**: `sleep`, `spawn`, `land`, `fall`, `pat`, `poke`, `dance_2`,
  `cheer`

| # | File name | Frames | Grid (cols x rows) | Sheet size | FPS | Loop |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `idle.png` | 8 | 4 x 2 | 1024 x 512 | 8 | yes |
| 2 | `move_side.png` | 6 | 3 x 2 | 768 x 512 | 12 | yes |
| 3 | `move_front.png` | 6 | 3 x 2 | 768 x 512 | 12 | yes |
| 4 | `move_back.png` | 6 | 3 x 2 | 768 x 512 | 12 | yes |
| 5 | `dance_1.png` | 12 | 4 x 3 | 1024 x 768 | 12 | yes |
| 6 | `wave.png` | 6 | 3 x 2 | 768 x 512 | 10 | no |
| 7 | `drag.png` | 3 | 3 x 1 | 768 x 256 | 6 | yes |
| 8 | `snack_eat.png` | 6 | 3 x 2 | 768 x 512 | 10 | no |
| 9 | `sleep.png` | 4 | 2 x 2 | 512 x 512 | 6 | yes |
| 10 | `spawn.png` | 6 | 3 x 2 | 768 x 512 | 12 | no |
| 11 | `land.png` | 4 | 2 x 2 | 512 x 512 | 12 | no |
| 12 | `fall.png` | 3 | 3 x 1 | 768 x 256 | 8 | yes |
| 13 | `pat.png` | 6 | 3 x 2 | 768 x 512 | 10 | no |
| 14 | `poke.png` | 4 | 2 x 2 | 512 x 512 | 10 | no |
| 15 | `dance_2.png` | 12 | 4 x 3 | 1024 x 768 | 12 | yes |
| 16 | `cheer.png` | 6 | 3 x 2 | 768 x 512 | 10 | no |

If your generator cannot hit the exact pixel dimensions, keep the same grid, frame
order and transparent background, and state the actual pixel size clearly; the
frames will be resampled per cell. Do not merge two animations into one image, and
do not add frames beyond the listed count.

## 4. Animation direction, frame by frame

Frame numbers below are 1-based and fill each grid left to right, top to bottom.
"Left" and "right" mean the viewer's left and right.

### 1. `idle` - 8 frames, 4x2, loop (8 fps)

Grib stands facing the viewer, alive but relaxed.

- f1: neutral pose. Eyes open, mischievous closed-mouth fanged grin, arms relaxed
  slightly away from the body, tail curling up on the right with the tuft swaying
  gently right.
- f2: inhales and rises about 2 px, chest/belly slightly fuller, head tilts about
  1.5 degrees right, hands drift out a touch, tail tuft sways left.
- f3: peak of inhale, still tilted right, eyes open, happy grin, tuft moving right.
- f4: starting to settle, tilt returning to center, tail tuft at far right.
- f5: passing through neutral height, slight squash beginning, tuft swinging left.
- f6: exhale low point, body squashes about 1.5% shorter and slightly wider, hands
  settle a little lower, tuft at far left.
- f7: blink: both eyes closed as soft curved lash lines, tiny head dip, tail tuft
  returning right.
- f8: eyes open again, rising back toward neutral, tuft near center-right, leading
  smoothly into f1.
- Feet stay planted throughout. Tail sways continuously out of phase with the body.

### 2. `move_side` - 6 frames, 3x2, loop (12 fps)

Profile / three-quarter walk **facing screen right**. Each cycle is two steps.

- f1: right foot steps forward (reaches about 14 px to the right), left foot
  pushes back; left arm swings forward, right arm back; body leans forward about
  6 degrees; tail streams out behind (to the left) with the tuft trailing.
- f2: passing pose, feet come together under the body, body bounces up about 5 px,
  tail lifts a little.
- f3: left foot swings forward past the right, right arm swings forward, left arm
  back; lean stays forward; tail streams slightly lower.
- f4: right foot steps forward again, mirroring f1's leg positions; opposite arm
  forward; tail sways.
- f5: passing pose with the second bounce, tail lifts.
- f6: left foot swings through, transitioning back into f1.
- Eyes open and looking right, cheeky grin, cheeks blushed slightly. The whole
  character clearly faces right.

### 3. `move_front` - 6 frames, 3x2, loop (12 fps)

Walking toward the viewer (front view). Two steps per cycle.

- f1: left foot steps (lifts about 7 px and slides forward), body tilts slightly
  left, right arm swings forward, left arm back, eyes open, grin.
- f2: right foot planted, passing pose with a 5 px upward bounce, body upright,
  arms passing the sides, tail swung left.
- f3: right foot lifts and steps forward, body tilts slightly right, left arm
  swings forward, tail swung right.
- f4: left foot planted, body leaning right, arms passing, tail swinging back.
- f5: second bounce at the passing pose, left foot starting to lift, body upright.
- f6: left foot stepping forward again, leaning left, leading into f1.
- A confident, bouncy little march. Tail sways opposite to the hips.

### 4. `move_back` - 6 frames, 3x2, loop (12 fps)

Walking away from the viewer, seen from behind. Same rhythm and timing as
`move_front`.

- No face at all: back of the round head with both horns, a soft highlight on the
  upper left of the head, the back of the pear body with two or three small darker
  violet back spots along the spine, no belly patch, no eyes, no mouth, no claws
  (hands are plain rounded paws).
- The tail is the star from this angle: it exits the lower back and swings widely
  left and right with every step, tuft clearly visible.
- Arms swing at the sides, feet alternate lifting with each step, body tilts
  left/right with the bounce, with the 5 px bounce on the passing frames (f2, f5).
- f1 left-foot lift and lean left, f2 bounce and tail center-left, f3 right-foot
  lift and lean right with tail right, f4 lean right with tail far right, f5 bounce
  and tail center-right, f6 left foot lifting, tail swinging left, into f1.

### 5. `dance_1` - 12 frames, 4x3, loop (12 fps)

The groovy dance: a bouncy two-beat side-to-side strut.

- Beats land on f1 and f7 (two beats per loop).
- f1: sway to the left: body shifts about 6 px left and tilts about 10 degrees
  left, left arm pumps up high (hand near head height), right arm low, left foot
  lifts slightly, tail whips right.
- f2: peak of the left sway, body lowest, hips swung left, happy squinty eyes,
  open laughing mouth, tail continuing right.
- f3: starting back toward center, left arm still high, right arm rising, small
  hop begins.
- f4: hop about 10 px up at center, both arms at mid height, toothy grin, tail
  swinging through center.
- f5: landing on the right side, body tilting right, right arm rising, tail
  swinging left.
- f6: sway to the right building.
- f7: sway to the right: body shifts about 6 px right and tilts about 10 degrees
  right, right arm pumps up high, left arm low, right foot lifts, tail whips left.
- f8: peak of the right sway, body lowest, open laughing mouth, tail continuing
  left.
- f9: returning to center, right arm still high, left arm rising, hop begins.
- f10: second hop about 10 px up at center, both arms mid, grin, tail swinging
  through.
- f11: landing toward the left, left arm rising, tail swinging right.
- f12: left side building, leading smoothly into f1.
- Eyes are happy closed arcs (^ ^) the whole time. Mouth alternates open laugh
  with tongue (f1-f3, f7-f9) and wide fanged grin (f4-f6, f10-f12). Blush on.
  The tail whips opposite to the sway like a happy pendulum.

### 6. `wave` - 6 frames, 3x2, one-shot (10 fps)

A friendly hello, front view.

- f1: neutral standing pose (same as `idle` f1), eyes open, grin.
- f2: right arm lifts up beside the head, hand open with claws relaxed, eyes turn
  happy (squinty arcs), mouth becomes a warm smile with one tiny fang, slight lean
  left to counterbalance.
- f3: hand waves out to the right, hand tilted right, tail swishing right.
- f4: hand waves back to the left, tail swishing left, head tilts slightly right.
- f5: hand waves right again with a tiny happy bounce (2 px), tail right.
- f6: arm lowering back toward the side, happy eyes and grin, nearly neutral
  standing, ready to blend into `idle`.
- Left arm stays relaxed at the side throughout.

### 7. `drag` - 3 frames, 3x1, loop (6 fps)

Grib has been picked up and is dangling in the air.

- f1: body slightly stretched tall and tilted about 4 degrees left, arms flung up
  and out (hands near shoulder height), legs dangling: left leg hanging lower,
  right leg kicked slightly out, wide shocked eyes with shrunken pupils, wavy
  "eep!" mouth, tail stiff with tuft curled upward.
- f2: body upright and stretched, both arms thrown higher, legs spread apart
  mid-kick, wide eyes, wavy mouth, tail straight down with tuft flicking.
- f3: body tilted about 4 degrees right, arms out, legs swinging the other way:
  right leg lower, left leg kicked out, wide eyes, wavy mouth, tail swaying the
  other way.
- Rapid flailing legs + rigid raised arms sell "held up by the scruff". No feet
  planted; the drawing still stays centered on x = 128 inside the safe area.
- Loops f1 -> f2 -> f3 -> f1.

### 8. `snack_eat` - 6 frames, 3x2, one-shot (10 fps)

Cookie time! Front view. Grib holds a round chocolate-chip cookie with both
hands. The cookie is part of the drawing in f1-f4.

- f1: holds the cookie (about 28 px across: golden `#e6b45f`, dark chips, dark
  outline, small bone highlight) in both hands in front of the chest at about
  mouth height. Mouth wide open with tongue, eager eyes open, blush strong, little
  bounce up.
- f2: leans in, mouth opens wider, cookie pulled close to the mouth, eyes happy
  squinty, tail wagging right.
- f3: first big chomp: mouth stretched into a huge round chomp, eyes squeezed
  happy, cookie reduced to a bitten piece (about 18 px, bite taken out of the top),
  cheeks fuller, tail wagging left.
- f4: second chomp: mouth still chomping, cookie reduced to a small last piece
  (about 8 px) near the mouth, tail wagging right.
- f5: cookie is gone. Cheeks puffed out mid-chew, mouth a tiny closed line, eyes
  happy arcs, both hands lowering toward the belly, tail still.
- f6: satisfied: happy closed eyes, big closed-mouth smile, strong blush, hands
  resting on the round belly, tail doing a final happy curl. Close to neutral
  standing so it blends back into `idle`.
- The app sprinkles falling crumbs around the mouth at runtime; do not draw crumbs
  or a plate.

### 9. `sleep` - 4 frames, 2x2, loop (6 fps)

Standing doze, front view. Grib fell asleep on its feet.

- f1: eyes closed as soft downward curved lashes, relaxed tiny closed mouth (a
  small content line), body slumped slightly (about 6% shorter and a bit wider),
  arms hanging slack a little farther from the body, head tipped about 2 degrees
  left, softer blush, tail lying low with the tuft on the ground.
- f2: lowest exhale, body squashes a touch more, mouth a tiny closed curve, tuft
  still.
- f3: slow inhale: body rises about 2-3%, mouth becomes a small sleepy "o" (snore
  puff), tail tuft lifts slightly.
- f4: peak inhale, body tallest of the cycle (still slightly slumped), mouth small
  "o", head tips about 2 degrees right, tuft twitches up, then eases back to f1.
- Do not draw "Zzz", bubbles, or floating letters; the app adds those itself.

### 10. `spawn` - 6 frames, 3x2, one-shot (12 fps)

Grib pops into existence. The whole character is drawn scaled about the feet
anchor (128, 224), centered horizontally.

- f1: tiny, about 38% of full size (roughly 70 px tall), feet near the anchor,
  wide surprised eyes, small "o" mouth, arms held out, tail stiff. Still a
  complete, centered little Grib, never cropped and never just a dot.
- f2: about 72% of full size, same wide-eyed "o" expression, arms out, tuft
  flicking right.
- f3: overshoots to about 108% (slightly taller than normal), eyes open, mouth
  open in a delighted "ta-da", arms flung out and slightly up, tail swinging left.
- f4: squashes down to about 95% (a little shorter and wider), open mouth, arms
  wide, tail swinging right.
- f5: rebounds to about 102%, eyes happy, big grin forming.
- f6: settles at exactly normal size (100%), same as the neutral standing pose
  with happy eyes and a cheeky grin.
- Each frame stays centered on x = 128 with the feet at the anchor line.

### 11. `land` - 4 frames, 2x2, one-shot (12 fps)

Grib lands after being tossed. Front view, feet anchored near y = 224.

- f1: impact squash: body flattened to about 82% height and 113% width, eyes
  squeezed shut, tiny closed mouth, arms flung out wide and slightly down, tail
  flipped up to the side. (About 150 px tall but wide: keep hands and tail inside
  the safe area.)
- f2: rebound: about 93% height and 105% width, eyes still shut, mouth tiny,
  arms lowering, tail dropping.
- f3: overshoot: stretched tall to about 105% height and 96% width with a small
  3 px upward pop, eyes open, cheeky grin, tail flicking up, arms out for balance.
- f4: settles to the neutral standing pose at 100% (same as `idle` f1, grin, eyes
  open, arms relaxed), ready to blend to `idle`.

### 12. `fall` - 3 frames, 3x1, loop (8 fps)

Grib is falling through the air after being tossed.

- f1: body tilted about 6 degrees left, stretched slightly tall, both arms thrown
  up above the shoulders with hands open, legs bent and tucked (feet a little
  higher than standing), wide yelling eyes with small pupils, big open mouth,
  tail streaming straight up behind with the tuft fluttering. Keep raised hands
  and tuft at or below y = 24 in the cell.
- f2: body nearly upright, tilted about 1 degree right, arms at their highest,
  legs kicking slightly apart, tail streaming up and swaying right.
- f3: body tilted about 13 degrees left, arms swept up and slightly to the right,
  legs tucked the other way, tail streaming up and swaying left, leading back
  into f1.
- Energetic wobble, like a startled cat in freefall.

### 13. `pat` - 6 frames, 3x2, one-shot (10 fps)

Grib receives headpats. Front view, feet planted; the squash comes from the head
pressing down from above.

- f1: head and body squish down to about 92% height (wider by ~4%), eyes closed
  in blissful happy arcs, big smile, blush turned up strongly, arms pushed out
  slightly to the sides, tail wagging right.
- f2: deepest squish, about 91% height, head dipped a little lower, huge blush,
  smile with one tiny fang, tail wagging left.
- f3: releases slightly to about 92.5%, small tilt right, eyes still happy arcs,
  tail wagging right.
- f4: rises to about 95%, body tilting gently left, arms settling, tail wagging
  left.
- f5: nearly back to normal, about 98%, happy closed eyes, content smile, blush
  still strong, tail up and wagging right.
- f6: back to the neutral standing pose with open eyes, cheeky grin, blush and a
  final tail curl.
- The fast happy tail wag in every frame is the heart of this animation.

### 14. `poke` - 4 frames, 2x2, one-shot (10 fps)

Grib gets poked and startles. Front view.

- f1: recoil crouch: body tilts about 7 degrees left and shifts about 3 px left,
  slightly squashed, eyes wide and round, mouth a tiny "o", both arms up in a
  defensive half-guard, tail snapping left.
- f2: big jolt: hops about 9 px up, tilts about 8 degrees right, shifts about 4 px
  right, legs tucked slightly, arms flung high, wide eyes, "o" mouth, tail
  whipping right.
- f3: wobble: tilts about 4 degrees left, small drop toward the ground, eyes still
  wide, mouth a wavy nervous line, arms half-raised, tail swinging left.
- f4: recovers to the neutral standing pose: feet planted, eyes open, cheeky
  grin as if nothing happened, arms relaxed, tail settling.

### 15. `dance_2` - 12 frames, 4x3, loop (12 fps)

The chaos dance: bigger, wilder, lankier than `dance_1`. Two beats per loop, one
to each side, with high kicks and sweeping arms.

- f1: downbeat left: body tilts about 13 degrees left, right leg kicks out to the
  right (about 20 px out and 15 px off the ground), both arms sweep up toward the
  left, tail whipping right, happy closed eyes, wide open laughing mouth.
- f2: peak tilt left, right leg at the top of the kick, arms at their highest on
  the left side, tail far right.
- f3: small hop at the top (about 7 px up) while still leaning left, right leg
  tucked, arms starting to sweep down through center, tail swinging through.
- f4: landing toward center, body upright, arms sweeping across at chest height,
  both feet briefly down, tail left.
- f5: moving into the right side, tilt starting right, left foot lifting, arms
  swinging right, tail far left.
- f6: tilt right building, left leg kicking out to the left, arms sweeping up to
  the right.
- f7: downbeat right: body tilts about 13 degrees right, left leg kicks out to the
  left (about 20 px out and 15 px off the ground), both arms up toward the right,
  tail whipping left, happy closed eyes, wide open laughing mouth.
- f8: peak tilt right, left leg at the top of the kick, arms highest on the
  right, tail far left.
- f9: second hop (about 7 px) while leaning right, left leg tucked, arms sweeping
  through center, tail swinging through.
- f10: landing toward center, body upright, arms at chest height, both feet down,
  tail right.
- f11: moving back toward the left side, tilt starting left, right foot lifting,
  arms sweeping left, tail far right.
- f12: left side building, right leg starting to kick out, leading smoothly into
  f1.
- Eyes happy closed arcs the whole time, mouth wide open laughing with tongue,
  strong blush. Arms and legs are looser and more exaggerated than in `dance_1`.
  Keep the kicking foot and sweeping hands inside the safe area.

### 16. `cheer` - 6 frames, 3x2, one-shot (10 fps)

A victory jump, front view.

- f1: quick anticipation crouch: body squashes to about 96%, arms begin to rise
  from the sides, eyes happy arcs, big open smile with tongue, tail lifting.
- f2: launches upward (about 8 px up), both arms thrown up in a wide V, hands
  open, feet just leaving the ground, body stretching slightly tall, tail
  streaming up to the left.
- f3: apex of the jump (about 9 px up): arms high and wide in the V, both feet
  tucked up by about 12 px, body stretched slightly tall, slight tilt right, happy
  eyes, huge open laugh, tail streaming up to the right, tuft high. Keep hands,
  horns and tuft at or below y = 24 (no clipping at the top edge).
- f4: descending (about 8 px up): arms still up but relaxing slightly, feet
  reaching down, slight tilt left, tail trailing.
- f5: landing softly (about 4 px up, almost down): knees/feet absorbing, arms
  lowering to shoulder height, happy eyes, big grin, tail settling.
- f6: back to the neutral standing pose at 100%: open eyes, big happy grin, arms
  relaxed at the sides, tail curled up, ready to blend into `idle`.

## 5. Self-check before you reply (required)

For every sheet, verify and report:

1. Exact sheet dimensions in pixels (columns x 256 by rows x 256) and frame count
   matching the table.
2. PNG with RGBA and a fully transparent background. No background rectangle, no
   checkerboard, no paper, no white matte, no shadow, no ground, no text, no
   labels, no frame numbers, no grid lines, no watermark, no sparkles/Zzz/hearts.
3. Every cell contains a complete character, correctly centered on x = 128, feet at
   y = 224, with at least 24 px of transparent margin on all four sides (character
   inside x 24..232, y 24..232). Nothing is cropped.
4. `idle` character height is 180-200 px; all other animations (except `spawn`)
   stay within about 20% of that. `spawn` frames shrink about the feet anchor and
   are complete, centered mini-Gribs.
5. The same Grib appears in every frame: identical palette, proportions, line
   weight, horn shape, eye style, tail shape and tuft. Consistent lighting and
   shading direction across sheets.
6. Loop sheets flow from the last frame back into frame 1. One-shot sheets start
   and end near the neutral standing pose.
7. `move_side` faces screen right. All other sheets are front view except
   `move_back` (back view) and `drag` (front, dangling).
8. Frame order is left to right, top to bottom, and there are no empty or repeated
   trailing frames.

Reply with: the list of sheets produced (with pixel sizes), any deviations from
this brief, and the results of the self-check. If something cannot be produced in
one pass, produce the P0 sheets first, one image per animation.

--- PROMPT END ---

---

## Quick reference: what the app does with each animation

| Animation | Role in the app |
| --- | --- |
| `idle` | Default state: standing, following cursor, or resting after finishing an action. |
| `move_side` | Moving mostly horizontally, and all movement in floor mode. Mirrored when walking left. |
| `move_front` | Moving mostly downward (toward the viewer) in float mode. |
| `move_back` | Moving mostly upward (away from the viewer) in float mode. |
| `dance_1` | `dance` / "Dance" chip. |
| `dance_2` | `dance 2` / "Dance 2" chip, and random idle fidgets. |
| `wave` | Random idle fidget. |
| `cheer` | `cheer` / "Cheer" chip, random fidget, and fallback if `snack_eat` is missing. |
| `snack_eat` | After reaching a snack spot (random `snack` or "Pick a snack spot" on the console). |
| `drag` | While the pet is being dragged with the mouse. |
| `fall` | While the pet is falling after being thrown. |
| `land` | Brief squash when the pet touches down after a throw. |
| `spawn` | Plays once when the app starts. |
| `sleep` | `sleep` / "Nap" chip. Wakes on click or `wake up`. |
| `pat` | Clicking the pet's head/cheek zone (petted). |
| `poke` | Clicking anywhere else on the pet, or clicking a sleeping pet to wake it. |

Particles drawn by the app (do not bake into sheets): floating music notes while
dancing, sparkles for cheering, hearts for pats, dust puffs on landing, crumbs for
snacks, and "Zzz" while sleeping.
