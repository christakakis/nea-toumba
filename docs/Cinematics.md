# Cinematic main menu

The home screen plays a camera tour of the live Three.js scene, the same scene the explorer uses. There are no videos or stills. When the model changes, the tour shows the new model automatically.

## Choice of presentation

The picker uses two stills. Once a choice is made the director drives the real scene. `designs.ts` supplies the December shot list unchanged. For September, `septemberTour` changes the aerial reveal path and the plaza path and target. Both versions use the same timing, captions, navigation modes, arrival indices, light cues and easing. `Director.use()` resets the shot index and rebuilds the two splines. The explorer retains a manually chosen lighting preset separately from the director.

## Files

| File | Role |
|---|---|
| `src/shots.ts` | The shot list. Data only. |
| `src/director.ts` | Plays shots on the shared camera (`Director`), and builds the coordinate frame (`frame`). |
| `src/viewer.ts` | Runs the director while the menu is open. Also handles crossfades, per-shot lighting and scene-group visibility. |

The director never imports geometry modules. It only sees a `Frame` built from the stands' bounding box and the teleport destinations in `navigation.ts`.

## Shot fields

```ts
{
  id: "gate4-fan-wall",          // unique, used by tools/check-tour.mjs
  seconds: 12,                   // duration
  fov: [56, 44],                 // vertical FOV at start and end (eased)
  path: (f) => [...],            // camera spline points (Catmull-Rom, centripetal)
  look: (f) => [...],            // look-target spline, same timing (1 point = fixed target)
  enter: 4,                      // destination that "Explore the stadium" uses during this shot
  scope: "interior",             // "interior" hides the city, "exterior" hides the stands, "all" draws both
  caption: ["Plaza", "Πλατεία"],  // English, Greek
  light: 1,                      // lighting preset (0 Day, 1 Night, 2 Pyroshow)
}
```

Speed comes from `seconds` and the length of the path. Points are sampled by arc length, so the speed stays even. The easing (`ease` in director.ts) is mostly linear with soft ends. The camera never stops, so the crossfade into the next shot stays alive. Every frame sets orientation with `lookAt` and world up, so there is never any roll.

## Coordinates: stay relative

Write points through the frame helpers, not as raw vectors:

- `f.bowl(x, y, z)` gives metres from the centre spot, written for the v6 stands (`reference` in shots.ts: half-width 80.86, half-length 100.7, height 39.6). At runtime each axis is scaled by the live bounds of the `stands` group. A wider or taller future bowl stretches every interior and aerial path to match.
- `f.at(stop, dx, dy, dz)` gives an offset from teleport destination `stop`'s eye position, in unscaled metres.
- `f.aim(stop, dx, dy, dz)` gives an offset from that destination's look target. The entrance shots use `f.aim(0)`, the facade eagle that destination 1 already frames.

If a destination moves in `navigation.ts`, every shot anchored to it moves too.

## Transitions

- **Between shots:** the last frame of the outgoing shot is copied into the `#veil` canvas at half resolution and faded out over the first frame of the next shot (1.5 s for automatic cuts, 0.7 s for skips). The crossfade also hides the frame where a lighting change rebuilds the environment probe.
- **Into exploration:** a crossfade, then a 1.1 s field-of-view settle at the destination. Nothing moves through geometry on the way in.
- **Back to the menu:** the exploration view is saved for **Resume where you left off**. The tour continues from the next shot. The scene is never rebuilt.
- **Reduced motion:** the tour starts paused, crossfades become cuts and the settle is skipped.

## Lighting

Every shot names its preset and the menu always uses it. Picking a preset in Settings from the menu shows it on the current shot and saves it for the explorer; the next shot returns to its own light. Entering the explorer applies the saved preset, or the light of the current shot if none was ever picked.

## Order

| | Shot | Light |
|---|---|---|
| 01 | Κάθοδος / Descent | Night |
| 02 | Εναέρια άποψη / Aerial reveal | Night |
| 03 | Εσωτερικό / Stadium interior | Night |
| 04 | Pyroshow · Ορίζοντας / Skyline | Pyroshow |
| 05 | Πλατεία / Plaza | Day |
| 06 | Pyroshow · Στέγη / Roof | Pyroshow |
| 07 | Άνω διάζωμα / Upper tier | Night |
| 08 | Pyroshow · Άνω διάζωμα / Upper tier | Pyroshow |
| 09 | Κερκίδες / The stands | Day |
| 10 | Γήπεδο / Pitch | Night |

The array order in `src/shots.ts` is the play order and the tour loops. `npm run check` fails if the order or a preset changes, so update tools/check-tour.mjs with any intended change.
