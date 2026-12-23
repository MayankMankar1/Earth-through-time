# Earth Through Time

An 11½-minute film about the 4.5-billion-year history of Earth, drawn live in the browser with WebGL 2. There is no video and there are no still images: every frame is rendered in real time, with narration, an orchestral score, subtitles and a timeline.

Seventeen chapters run from the dust around the young Sun, through the first oceans, Snowball Earth, the Cambrian seas, the dinosaurs and the Chicxulub impact, to mammals, humans and the present day.

## Run it

The film uses JavaScript modules, so it needs a local web server. Opening `index.html` directly will not work.

```sh
python -m http.server 8000
```

Then open <http://localhost:8000>. There is nothing to install or build. Use an up-to-date desktop browser with hardware graphics turned on.

## Controls

| Key | Action |
|---|---|
| Space or K | Play or pause |
| Hold J | Rewind |
| Left, Right | Back or forward 5 seconds (15 with Shift) |
| P, N | Previous or next chapter |
| R | Replay this chapter |
| C, M, F | Subtitles, mute, full screen |

You can also drag along the timeline, pick from the chapter list, and change the picture quality.

## How it is organised

| Path | What it holds |
|---|---|
| `index.html`, `css/`, `fonts/` | The page and the player's look |
| `js/main.js` | The player: clock, sound, titles, timeline, controls, automatic quality |
| `js/story.js` | Subtitles, labels, dates, era colours and credits |
| `js/film.js` | Shots, cameras, dissolves, scene loading |
| `js/engine.js`, `js/glsl.js` | The renderer: sky, clouds, light shafts, fog, motion blur, depth of field, grade |
| `js/planet.js`, `terrain.js`, `water.js`, `sea.js`, `flora.js`, `fx.js` | Building blocks for scenes |
| `js/creature.js`, `species.js`, `gait.js` | Animals: skinning, materials, fur, walking |
| `js/chapters/` | One file for each chapter |
| `assets/` | Models, textures, height maps, plate motions |
| `audio/` | Score with effects (`name.mp3`) and narration (`name_v.mp3`) for each chapter |
| `tools/` | The scripts that made the models, textures, narration and score, and the test tools |
| `test.html` | A bare page that the test tools use to render single frames |

The scripts in `tools/` are included for reference. They contain fixed paths from the machine they were written on (`/home/claude/...`) and need source data that is not in this repository, so edit the paths before running them.

## Status

This is the first complete cut. It has been tested in software rendering only, not yet on a real graphics chip. The next step is to raise the picture quality, starting with one test scene.

## Science

Continents move according to a published plate model, and plants match their period. Dates and creature sizes follow published research. Colours, sounds and behaviour of extinct animals are informed guesses.

## Credits

- **Plate motions:** Merdith et al., *Earth-Science Reviews*, 2021 (CC BY 4.0), via the GPlates Web Service. Converted to a compact format for this film.
- **Earth and Moon imagery:** NASA.
- **Human figures:** based on MakeHuman (CC0), re-proportioned for *Australopithecus*.
- **Surface textures:** ambientCG (CC0) and Babylon.js Assets (CC BY 4.0), resized and recoloured.
- **Orchestral samples:** VSCO 2 Community Edition (CC0).
- **Narration:** a synthetic voice, Kokoro (Apache 2.0).
- **3D library:** three.js (MIT).
- **Typefaces:** Marcellus and Instrument Sans (SIL Open Font License; see `fonts/`).
- **Period boundaries and colours:** International Chronostratigraphic Chart.
