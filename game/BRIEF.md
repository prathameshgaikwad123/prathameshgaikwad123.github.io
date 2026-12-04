# Gravity Jar --- Portfolio Micro-Game

## Claude Code Implementation Brief + AI Asset Generation Prompts

------------------------------------------------------------------------

# 1. Project Overview

Build a small, highly polished interactive physics game for a personal
portfolio website.

The concept is simple:

> **Gold coins fall through a dark space. The player controls gravity
> and must guide the coins into a glass jar.**

The game should feel like a **premium interactive digital experiment**,
not a conventional mobile/casual game.

The visual language is:

-   **Black** --- environment / negative space
-   **Electric blue** --- glass, gravity and the jar's energy/light
-   **Warm metallic gold** --- coins, reward and value
-   **Photorealistic 3D assets**
-   **Minimal interface**
-   **Subtle cinematic effects**
-   **No cartoon/gamey UI**

The game should be something a visitor discovers and plays while
exploring the portfolio.

------------------------------------------------------------------------

# 2. Core Gameplay Concept

The screen contains a glass jar positioned approximately in the
center/lower-center.

Gold coins continuously spawn above the play area and fall according to
gravity.

The player does **not drag individual coins**.

Instead, the player controls the **direction of gravity**.

Example:

``` text
                 🪙
                 ↓
                 ↓
                 ↓

              ╭──────╮
              │      │
              │      │
              │      │
              ╰──────╯
```

If gravity points left:

``` text
                 🪙
               ↙
             ↙
           ↙

          ╭──────╮
          │      │
          │      │
          ╰──────╯
```

If gravity points right, coins move toward the right.

The objective is to manipulate gravity so that the falling coins
eventually enter the jar.

------------------------------------------------------------------------

# 3. Interaction

## Desktop

Use mouse position to influence gravity.

The cursor position relative to the center of the game determines the
gravity vector.

The farther the cursor is from the center, the stronger the directional
influence.

The experience should feel smooth rather than binary.

Do not make the coin instantly snap toward the cursor.

Use interpolation / smoothing so gravity changes naturally.

Also support:

-   Left / Right arrow keys
-   A / D keys

as an optional fallback.

------------------------------------------------------------------------

## Mobile

If device orientation permission is available, use device orientation to
influence gravity.

The experience should respond naturally when the phone is tilted.

If orientation access is unavailable or denied, provide a simple
touch/drag interaction fallback.

Do not rotate the entire webpage.

The **physics world changes gravity**, not the website itself.

------------------------------------------------------------------------

# 4. Game Flow

## State 1 --- Discovery / Idle

The visitor initially sees:

-   black background
-   glowing glass jar
-   large negative space
-   no excessive UI

After a short delay, one gold coin slowly appears/falls.

A subtle instruction can appear:

> **Control gravity**

Then:

> **Fill the jar.**

Do not immediately cover the screen with instructions.

The interaction should be discoverable.

------------------------------------------------------------------------

## State 2 --- Tutorial

Start with one or a few coins.

The player learns that moving the cursor / rotating the device changes
gravity.

Keep this stage very short.

------------------------------------------------------------------------

## State 3 --- Main Game

Coins spawn progressively.

Suggested progression:

### Level 01

1 coin at a time.

### Level 02

Several coins.

### Level 03

Faster coin spawning.

### Level 04

More unpredictable trajectories and coin-to-coin collisions.

### Final

Fill the jar to approximately 80--90%.

The game should remain short.

Target playtime:

**30--90 seconds.**

------------------------------------------------------------------------

# 5. Physics

Use a proper 2D physics engine rather than manually animating every
coin.

Recommended:

-   Matter.js

or another lightweight browser-compatible physics engine if the project
already has a suitable physics system.

Each coin should behave as a physical rigid body.

Required behavior:

-   gravity
-   velocity
-   angular velocity
-   rotation
-   collisions
-   friction
-   restitution/bounce
-   collision with jar boundaries
-   collision with other coins
-   detection when a coin enters the jar

The coins should feel slightly heavy.

Avoid exaggerated bouncing.

The physics should look believable and premium.

------------------------------------------------------------------------

# 6. Important Jar Physics

The visible jar image is primarily a visual layer.

Create an invisible physics representation of the jar.

The physics geometry should approximate:

-   left wall
-   right wall
-   bottom
-   opening
-   inner boundaries

The jar must remain visually transparent while coins interact with its
invisible collision geometry.

The coin should visually disappear into the jar when it passes through
the opening.

Use layering carefully.

Recommended visual layering:

``` text
BACKGROUND

    ↓

COIN PARTICLES / ATMOSPHERE

    ↓

FALLING COINS

    ↓

COINS INSIDE JAR

    ↓

GLASS / FRONT BODY

    ↓

JAR RIM / FRONT OPENING

    ↓

LIGHT / REFLECTION EFFECTS

    ↓

UI
```

The exact layering can be adjusted based on the supplied assets.

------------------------------------------------------------------------

# 7. Coin Entering the Jar

When a coin successfully enters the jar:

1.  Detect the coin crossing the jar opening.
2.  Allow the physics body to continue naturally.
3.  Visually place it behind the appropriate glass/rim layer.
4.  Trigger a very subtle gold/blue interaction flash.
5.  Increment the coin count.
6.  Slightly increase the jar fill state.
7.  Play a restrained impact sound if audio is included.

Do NOT make this a large explosion.

The effect should be elegant.

------------------------------------------------------------------------

# 8. Jar Fill

Do not simply swap the empty jar for a static full-jar image during
normal gameplay.

Use individual physical coins.

The static full-jar asset should primarily be used as:

-   reference
-   final-state enhancement if appropriate
-   transition/end-state visual

The actual gameplay pile should be generated from physical coin bodies.

As more coins accumulate:

-   coins naturally stack
-   the pile becomes denser
-   the jar appears progressively filled

When the jar reaches the target fill level:

Trigger the completion state.

------------------------------------------------------------------------

# 9. Completion State

When the jar reaches approximately 80--90% full:

Subtle visual transition.

Suggested copy:

> **Filled.**

Then:

> **You made gravity work for you.**

Optional stats:

``` text
COINS
47

TIME
00:38

SCORE
2,480
```

Keep typography minimal.

Then:

> **PLAY AGAIN**

Do not use generic arcade-game language such as:

-   GAME OVER!!!
-   LEVEL COMPLETE!!!
-   AMAZING!!!
-   YOU WIN!!!

The project should feel like an experimental portfolio interaction.

------------------------------------------------------------------------

# 10. Scoring

Keep scoring simple.

Possible formula:

-   successful coin = base points
-   consecutive successful coins = combo multiplier
-   fast successful placement = small bonus
-   missed coins = no penalty or very small penalty

Do not make scoring dominate the experience.

The primary reward is visual: watching the jar fill.

------------------------------------------------------------------------

# 11. Visual Direction

The attached/generated assets establish the art direction.

## Glass Jar

The jar is:

-   transparent glass
-   premium
-   realistic
-   cool electric-blue reflections
-   subtle blue illumination
-   dark studio environment
-   clean black background

The blue light should feel physically integrated with the glass rather
than like a giant neon effect.

------------------------------------------------------------------------

## Gold Coins

The coins are:

-   rich warm metallic gold
-   realistic
-   precision-machined
-   crisp outer rim
-   ridged edge
-   subtle surface texture
-   premium product-photography appearance

The coin should have a restrained golden illumination.

IMPORTANT:

The coin must NOT look magical.

Do not use:

-   lightning
-   electrical arcs
-   orbital rings
-   Saturn-like rings
-   giant halos
-   flames
-   explosions
-   giant light beams
-   fantasy symbols
-   excessive particles

The coin's signature effect should feel like subtle light integrated
into the metal.

------------------------------------------------------------------------

# 12. Visual Relationship Between Blue and Gold

This is a critical design rule.

### Jar

**Blue light → glass**

### Coin

**Gold light → metal**

They should feel like two parts of the same visual system.

When they interact:

**Gold coin enters blue-glowing jar → subtle blue/gold interaction →
settles back to normal.**

The interaction should be the most visually interesting moment, but
still restrained.

------------------------------------------------------------------------

# 13. Background

Use a very dark black background.

Avoid:

-   complicated scenery
-   stars
-   space backgrounds
-   textures that distract
-   gradients that overpower the assets

The black negative space is intentional.

The player should primarily see:

**Gold + Blue + Black.**

------------------------------------------------------------------------

# 14. UI Direction

Build UI with HTML/CSS rather than generating UI images.

Keep it minimal.

Possible HUD:

``` text
COINS  12                         SCORE 840
```

or simply:

``` text
12 / 50
```

Use a refined modern typeface.

Avoid:

-   game HUD panels
-   excessive borders
-   giant buttons
-   cartoon icons
-   unnecessary cards
-   bright colors

The game should visually belong to a high-end design portfolio.

------------------------------------------------------------------------

# 15. Gravity Indicator

Use a subtle directional indicator.

It should only appear briefly when gravity changes significantly.

Example:

``` text
          ↗
       GRAVITY
```

Then fade out.

The indicator should be:

-   thin
-   minimal
-   white / very pale blue
-   subtle
-   non-distracting

Do not leave a large arrow permanently on screen.

------------------------------------------------------------------------

# 16. Responsive Behavior

The game must work on:

-   desktop
-   laptop
-   tablet
-   mobile

Desktop:

-   mouse gravity
-   keyboard fallback

Mobile:

-   device orientation if available
-   touch fallback

The game canvas should resize responsively.

Do not distort the jar.

Maintain the jar's aspect ratio.

Maintain safe margins around the game area.

------------------------------------------------------------------------

# 17. Performance Requirements

This is a portfolio website, so performance is important.

Requirements:

-   lazy-load game assets when the game section approaches viewport
-   use optimized WebP/AVIF where appropriate
-   use PNG only where transparency requires it and compression is
    acceptable
-   avoid unnecessarily huge textures at runtime
-   limit simultaneous physics bodies
-   use object pooling for coins where practical
-   use requestAnimationFrame / physics engine update loop correctly
-   avoid memory leaks
-   pause physics when the game is not visible
-   respect reduced-motion preferences where appropriate

The game should not noticeably slow down the portfolio website.

------------------------------------------------------------------------

# 18. Accessibility

Provide:

-   keyboard controls
-   accessible start/replay controls
-   visible focus states
-   reduced-motion mode
-   a non-device-orientation fallback on mobile
-   sufficient contrast for UI
-   instruction text that does not rely exclusively on animation

The game should still be understandable if motion is reduced.

------------------------------------------------------------------------

# 19. Sound Design --- Optional

If audio is added, keep it extremely subtle.

Possible sounds:

-   coin movement / light metallic tick
-   coin collision
-   coin entering jar
-   completion tone

Avoid:

-   arcade sounds
-   casino sounds
-   loud jingles
-   aggressive music

The sound should feel like premium product interaction.

Audio should start only after user interaction because browsers commonly
restrict autoplay.

------------------------------------------------------------------------

# 20. Asset Structure

Create a clean asset structure similar to:

``` text
/game
  /assets
    /jar
      jar-empty.png
      jar-full.png
      jar-rim.png

    /coins
      coin-main.png
      coin-angle-01.png
      coin-angle-02.png
      coin-edge.png
      coin-pile.png

    /effects
      gold-glow.png
      blue-glow.png
      gold-impact.png
      gravity-indicator.png
```

If the actual supplied filenames differ, inspect the project and map the
assets correctly rather than duplicating them unnecessarily.

------------------------------------------------------------------------

# 21. Asset Rules

The individual coin should be reusable.

Do NOT create a separate image for:

-   every falling position
-   every rotation
-   every bounce
-   every coin state

Use one or several high-quality master coin assets and manipulate them
through CSS/canvas/physics.

Likewise, do not generate dozens of jar states.

The physics system should create the gameplay.

------------------------------------------------------------------------

# 22. AI ASSET PROMPTS

The following prompts are the prompts used to establish the visual asset
system.

------------------------------------------------------------------------

## Prompt A --- Empty Glass Jar

> Create a premium photorealistic transparent glass jar for a futuristic
> interactive portfolio game. The jar is centered and viewed straight-on
> from a slightly elevated studio-product-photography perspective. It
> has a clean open mouth and thick transparent glass with physically
> accurate refraction, realistic internal reflections and crisp glass
> edges. Add restrained electric-blue illumination and cool blue-white
> highlights integrated naturally into the glass, especially around the
> rim and lower edges. The environment is a deep pure-black studio
> background with generous negative space. The jar should feel elegant,
> minimal, futuristic and physically real, not like a cartoon or game
> asset. No lid, no label, no text, no coins, no objects. Native 8K or
> higher, extremely sharp micro-detail, clean transparent edges,
> realistic glass physics, no pixelation, no blur, no compression
> artifacts.

------------------------------------------------------------------------

## Prompt B --- Master Gold Coin

> Create a single premium photorealistic gold coin isolated against a
> pure black background. The coin should look like a precision-machined
> luxury metal object, not generic game currency. Rich warm
> metallic-gold material, crisp circular silhouette, precision-machined
> outer rim, finely ridged edge, subtle concentric raised borders and
> elegant minimal face detail. Realistic metallic reflections and
> controlled studio highlights. Keep the face sophisticated and mostly
> clean; do not invent random currency symbols, people or text. Extreme
> macro product photography, cinematic but restrained lighting, native
> 8K or higher resolution, extremely sharp microscopic surface detail,
> crisp edges, realistic metal texture, no pixelation, no blur, no
> CGI/plastic appearance.

------------------------------------------------------------------------

## Prompt C --- Gold Coin Subtle Signature Illumination

> EDIT THE PROVIDED GOLD COIN IMAGE. Keep the coin itself almost
> completely unchanged. Add only a very subtle warm golden luminous
> treatment integrated into the coin itself, inspired by the restrained
> electric-blue illumination of the supplied glass jar reference. The
> illumination should appear primarily as a thin refined golden glow
> along selected parts of the outer rim, slightly brighter metallic
> highlights on raised edges, subtle internal golden luminance and a
> faint atmospheric glow immediately touching the coin silhouette. The
> effect must feel like the metal itself is softly illuminated from
> within, similar to a premium futuristic technology product. Do not add
> lightning, electrical arcs, sparks, dust, particles, orbital rings,
> circular energy waves, vertical beams, flames, smoke, fantasy symbols,
> halos or explosions. Keep the background pure black. Preserve the
> exact shape, thickness, ridged edge, proportions and realistic
> metallic material. Native 8K, extremely sharp macro product
> photography, physically accurate reflections, no blur, no pixelation,
> no excessive bloom.

------------------------------------------------------------------------

## Prompt D --- Coin Angle Variation

> Create a photorealistic gold coin matching the supplied master coin
> exactly in material, thickness, rim design, edge ridges, proportions,
> lighting language and visual quality. Change ONLY the viewing angle to
> create a natural variation. Slightly rotate the coin approximately
> 15--25 degrees so the metallic face and ridged edge are both visible.
> Keep the same premium warm gold material and restrained signature
> illumination. Pure black background, isolated object, native 8K,
> extremely sharp micro-detail, realistic metallic reflections, clean
> edges, no additional objects, no text, no fantasy effects.

------------------------------------------------------------------------

## Prompt E --- Edge-On Coin Variation

> Create the same supplied premium gold coin viewed almost edge-on,
> approximately 70--80 degrees rotated. Preserve the exact coin
> thickness, gold material, precision-machined ridged edge and visual
> identity. Show enough of the face to clearly identify it as the same
> coin. Keep lighting consistent with the master coin. Pure black
> background, isolated object, photorealistic macro product photography,
> native 8K, extremely sharp edge detail, realistic metallic
> reflections, no additional objects, no text, no decorative effects.

------------------------------------------------------------------------

## Prompt F --- Small Natural Coin Pile

> Create a small natural pile of approximately 6--8 identical premium
> gold coins matching the supplied master coin. The coins should be
> physically stacked and naturally overlapping, with different
> orientations: some face-up, some tilted, some partially hidden and
> some edge-on showing their precision-machined ridged sides. Rich warm
> metallic-gold finish, realistic contact shadows and reflections. The
> pile must look physically real and premium rather than like a CGI
> icon. Pure black background. No other objects. Native 8K, extremely
> detailed metallic surfaces, crisp edges, realistic studio lighting.

------------------------------------------------------------------------

## Prompt G --- Full Jar With Coins

> Using the exact supplied glass jar as the reference, create the same
> jar filled with realistic premium gold coins to approximately 85--90%
> of its internal capacity. Preserve the exact jar shape, proportions,
> camera angle, position, transparent glass material, electric-blue
> reflections and lighting. The coins must match the supplied master
> gold coin: rich warm metallic gold, precision-machined edges, ridged
> sides and subtle surface detail. Arrange the coins naturally and
> physically, with several attractive face-up coins visible through the
> glass and many partially overlapping and edge-on coins creating depth.
> Do not make the pile a dense mass of tiny indistinguishable coins.
> Pure black background. No coins outside the jar. Photorealistic luxury
> product photography, native 8K, extremely sharp glass and metallic
> detail, realistic refraction and reflections, no blur, no pixelation,
> no CGI appearance.

------------------------------------------------------------------------

## Prompt H --- Jar Rim / Opening Layer

> Create a highly detailed isolated transparent-glass jar mouth and
> front rim matching the supplied glass jar exactly. The asset must be a
> clean transparent layer intended for compositing over falling coins.
> Preserve the same glass thickness, circular opening, blue-white rim
> reflections, refraction and lighting direction as the supplied jar. No
> jar body below the rim. No coins. No background if transparency is
> supported. Photorealistic, premium product photography, native 8K,
> extremely crisp transparent edges and realistic glass reflections.

------------------------------------------------------------------------

## Prompt I --- Gold Impact Effect

> Create a minimal premium gold particle impact effect for a futuristic
> portfolio game. Tiny elegant gold-white sparks and a very small amount
> of luminous metallic dust dispersing from a central point. The effect
> must be subtle and refined, not an explosion. No lightning, no fire,
> no smoke, no large rays, no fantasy symbols. Isolated on transparent
> background. Cinematic realistic VFX, native 8K, crisp particles,
> controlled bloom.

------------------------------------------------------------------------

## Prompt J --- Blue-Gold Interaction Effect

> Create a very subtle premium interaction effect representing a warm
> gold coin entering a cool electric-blue glass jar. The effect should
> consist of a restrained blend of tiny warm-gold and cool-blue luminous
> particles concentrated at one small point, with a brief soft light
> pulse. It must feel physically integrated and technologically
> sophisticated. No explosion, no lightning, no magic, no large energy
> sphere, no orbital rings, no giant beams. Transparent background if
> possible. Minimal cinematic VFX, native 8K, realistic light scattering
> and controlled bloom.

------------------------------------------------------------------------

# 23. IMPORTANT ART DIRECTION RULES FOR CLAUDE CODE

Do not reinterpret the visual design.

Do not add:

-   gradients everywhere
-   glassmorphism cards
-   floating UI cards
-   neon cyberpunk UI
-   random glowing circles
-   excessive particles
-   cartoon elements
-   emoji
-   generic gaming HUD
-   giant instructions
-   unnecessary animations

The visual design must remain:

**Black + Electric Blue + Metallic Gold.**

The assets should remain the hero.

------------------------------------------------------------------------

# 24. Animation Philosophy

Animation should be smooth and physical.

Coins should:

-   accelerate naturally
-   rotate as they fall
-   bounce slightly
-   collide
-   settle
-   stack

Avoid:

-   linear movement
-   teleportation
-   snapping
-   exaggerated bounce
-   perfectly synchronized movement

The jar's blue light can subtly react when coins enter.

Gold coin illumination can slightly brighten during movement or impact,
but keep it subtle.

------------------------------------------------------------------------

# 25. Suggested Game Layout

Desktop:

``` text
┌─────────────────────────────────────────────┐
│                                             │
│  COINS 12                       SCORE 840    │
│                                             │
│                         🪙                  │
│                          ↓                  │
│                    🪙                        │
│                                             │
│                                             │
│                       ╭──────╮              │
│                       │      │              │
│                       │ 🪙   │              │
│                       │🪙🪙  │              │
│                       ╰──────╯              │
│                                             │
│                                             │
│                CONTROL GRAVITY              │
│                                             │
└─────────────────────────────────────────────┘
```

The actual implementation should not literally render the ASCII diagram.

It represents hierarchy only.

------------------------------------------------------------------------

# 26. Implementation Order

Claude Code should work in this order:

### Phase 1 --- Inspect existing project

Before modifying anything:

-   inspect framework
-   inspect routing
-   inspect existing design system
-   inspect current portfolio page
-   identify where the game should live
-   inspect available assets
-   identify build tooling
-   identify deployment setup

Do not unnecessarily replace the existing stack.

------------------------------------------------------------------------

### Phase 2 --- Build static scene

Create:

-   black game environment
-   jar placement
-   coin placement
-   basic UI

No physics yet.

Verify:

-   scale
-   composition
-   responsive behavior
-   asset quality

------------------------------------------------------------------------

### Phase 3 --- Physics prototype

Implement:

-   gravity vector
-   coin spawning
-   collision
-   jar collision boundaries
-   coin rotation
-   coin settling

Use placeholder/debug outlines temporarily if needed.

------------------------------------------------------------------------

### Phase 4 --- Gravity interaction

Implement:

-   mouse-controlled gravity
-   keyboard fallback
-   mobile orientation
-   touch fallback
-   smoothing

Test extensively.

------------------------------------------------------------------------

### Phase 5 --- Jar interaction

Implement:

-   coin entering jar
-   correct visual layering
-   coin count
-   fill progression
-   successful placement detection

------------------------------------------------------------------------

### Phase 6 --- Visual polish

Add:

-   gold coin illumination
-   blue jar glow
-   subtle impact effect
-   gravity indicator
-   smooth transitions
-   refined UI
-   optional sound

------------------------------------------------------------------------

### Phase 7 --- Game states

Implement:

-   idle
-   tutorial
-   playing
-   completion
-   replay

------------------------------------------------------------------------

### Phase 8 --- Performance and responsive QA

Test:

-   Chrome desktop
-   Safari if available
-   mobile viewport
-   touch
-   device orientation
-   keyboard
-   reduced motion
-   slow devices
-   resize behavior

------------------------------------------------------------------------

# 27. Acceptance Criteria

The implementation is considered complete only when:

-   The jar remains visually centered and undistorted.
-   Coins behave like physical rigid bodies.
-   Gravity direction can be controlled smoothly.
-   Coins can collide with one another.
-   Coins can enter and remain inside the jar.
-   Coins visually appear behind the jar's front glass/rim when
    appropriate.
-   The jar progressively fills with physical coins.
-   Completion triggers reliably.
-   Replay resets the physics state cleanly.
-   Desktop interaction works without requiring a phone.
-   Mobile has a usable interaction fallback.
-   No horizontal overflow is introduced.
-   No major performance regression occurs.
-   Assets remain sharp at high-DPI displays.
-   The game does not dominate the portfolio UI when it is not being
    played.
-   The experience feels like a premium interactive portfolio experiment
    rather than a generic web game.

------------------------------------------------------------------------

# 28. Final Design Principle

The most important principle is:

> **The physics should be the game. The visuals should make the physics
> feel magical without looking like magic.**

The visitor should initially notice the beautiful jar and gold coin.

Then they discover:

**"I can control gravity."**

Then:

**"I need to get the coins into the jar."**

Then:

**"The jar is filling."**

That discovery loop is the core experience.

Do not overcomplicate it.
