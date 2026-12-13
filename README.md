# Gravity Break

Open [Gravity Break.html](<./Gravity Break.html>) in a WebGL 2 browser to play offline. The game works best with a keyboard and mouse. Use the arrows at the bottom left to pick a course. Click **Start Run**. The clock starts when you move or use an ability.

## Run the city

| Course | What to learn |
| --- | --- |
| Skyline | Run straight ahead, jump from the orange arrows, flip at the blue arrows, and jump plus dash across the last gap. |
| Crosswind | Use short sideways movements to line up with offset roofs. Controls stay relative to your view when inverted. |
| Apex | Take the wider gaps at speed. Aim forward for the dash, then steer onto the next platform. |

| Input | Action |
| --- | --- |
| W A S D | Run and strafe |
| Mouse or arrow keys | Look around |
| Space | Jump |
| E or right mouse button | Invert gravity once per landing |
| Shift | Dash in the movement direction, with a 1.35 second cooldown |
| Space + Shift | Long jump |
| Esc or P | Pause, change settings or return to the menu |
| R | Restart the time trial |

On touchscreens, push the left pad, swipe the sky to look, and tap the action buttons. Landscape orientation gives more room. If the browser declines mouse capture, drag to look or use the arrow keys. Reduced motion disables the opening dive, camera bob, speed zoom, animated roll, and flying particles. The orientation still changes when you flip.

Falls return you to the most recent roof without stopping the clock. Personal bests and preferences use local browser storage when available. The offline file and development server keep separate records. This game has no account, public leaderboard or cloud sync.

## Design and research

The design goal is a first run the player can read at speed and a second run in which they can take a risk to save time.

- **Movement.** [GameSpot's summary of Maddy Thorson's movement breakdown](https://www.gamespot.com/articles/celeste-dev-explains-how-they-made-their-game-feel/1100-6474775/) describes forgiving inputs around ledges and landings. Gravity Break uses a 110 ms grace period after leaving a roof and a 140 ms jump buffer before landing. These are tuning choices for this game.
- **Route design.** [Game Informer's developer interview about designing a speedrun level](https://gameinformer.com/feature/2022/11/16/laying-the-smackdown) shows how small environmental cues can clarify an intended path. Here, orange takeoff strips and blue transfer rings are visible ahead of the action. The takeoff zone changes length with the gap.
- **Camera comfort.** The [Game Accessibility Guidelines on camera movement](https://gameaccessibilityguidelines.com/avoid-or-provide-option-to-disable-any-difference-between-controller-movement-and-camera-movement/) informed the reduced motion setting, adjustable field of view and look sensitivity.
- **Rendering.** [Three.js WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer) provides WebGL 2 rendering. [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) lets the skyline share repeated geometry and reduce draw calls. The simulation runs at a fixed 120 Hz independent of rendering speed under normal conditions, with a 100 ms cap on frame catch-up.
- **Input.** [MDN's Pointer Lock guide](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API) explains the relative movement used for mouse look.

## Recommended development order

1. Watch new players try Skyline without instructions. Check where they hesitate or fall, especially the first inverted landing. Measure frame times on real phones and midrange laptops.
2. Add optional translucent replays of the player's best run and split times. The most useful feedback is seeing exactly where the previous run pulled ahead.
3. Prototype a short wall run leading to an alternate route. Compare it with the original route for legibility, speed, and motion comfort before introducing grappling.
4. Add more districts with distinct visual landmarks and course-specific music. Consider shared challenges after replay timing can be validated.

## Development

Use Node 22 and npm in this folder. Dependencies are recorded in package-lock.json.

- `npm ci` installs dependencies for a fresh checkout.
- `npm run dev` launches Vite.
- `npm test` runs movement and course simulations. They include all three courses and a test that follows Skyline's earliest highlighted cues.
- `npm run build` checks TypeScript, builds the website in `dist` and regenerates the standalone HTML at the project root. The standalone file includes images, code, fonts and third-party notices.
- `npm run preview` serves the production build locally.

The two original generated images supply the menu background and sky panorama. The city, moving trains, platforms and transfer rings use real-time 3D geometry. Audio is synthesized using Web Audio. Desktop Chrome was tested with browser automation, including a complete offline Skyline run and record retrieval. Other browsers, actual phone controls and sustained frame rates on different hardware still need playtesting.
