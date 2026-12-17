# Thermal-Ink Atlas

**English** · [中文](#中文)

By [@yushengzhou](https://github.com/yushengzhou)

<p align="center">
  <a href="https://github.com/yushengzhou/thermal-ink-atlas/releases/download/v1.0.0/thermal-ink-atlas.mp4"><img src="media/loop.webp" width="640" alt="An ink drawing of a city block draws itself line by line, fills with colour, then turns into a heat map from 3 pm into the night"></a>
</p>

<p align="center">
  <b><a href="https://yushengzhou.github.io/thermal-ink-atlas/">Open the live atlas</a></b> ·
  <b><a href="https://github.com/yushengzhou/thermal-ink-atlas/releases/download/v1.0.0/thermal-ink-atlas.mp4">Watch the 44-second film</a></b> ·
  <a href="https://yushengzhou.github.io/thermal-ink-atlas/references.html">Sources</a>
</p>

Twelve hand-inked city blocks show where a city gets hot on a heat-wave day, and where it stays cooler.
Move a brass magnifier over the ink drawing to see the heat under it, turn the sun around a paper dial,
and see the asphalt, the shade, the water and the night.

Every block is made up, not a real place. Its temperatures are calculated by a simple model fed with
published measurements; they are not measured.

## Open it

- **Online:** <https://yushengzhou.github.io/thermal-ink-atlas/> and pick a block.
- **Offline:** download the repository and double-click any `cities/<block>/index.html`
  (for example `cities/asphalt-park/index.html`). Each block is one file of under 500 KB
  that needs no internet and no install.

## The loupe

Each block opens as a black-and-white ink drawing with a magnifier on it.

- **The lens** shows the heat view of the spot under it, 1.15 times larger. Its colours are how much hotter
  or cooler each surface is than the air. Over ground hotter than the air the lines shimmer and thin strands
  of warm air rise; both follow that same difference, so they die down where the ground has cooled.
- **Move the lens** by dragging its glass or handle, or click the map to set it there. Dragging anywhere
  else pans the map (the lens moves with it), and the lens stays put while you use the card or the dial.
- **The card** beside the lens gives the surface under the crosshair: its °C, how far it is above or below
  the air, and a small day curve (click it to set the time). On the retrofit block it also gives Before and
  After. **pin** keeps the spot with its time and value; the card then compares the lens with your last pin.
  At another hour it compares how far each is above the air, since the air has changed too.
  Up to three pins; click a pin to remove it.
- **Three faint dots** mark the block's hottest surface at 3 pm, its coolest at 3 pm and the one still
  furthest above the air at 10 pm, found in the model. Click a dot to go there at its hour; the card says why.
- **The dial** at the lower left sets the time: drag the sun from 6:00 to 23:00, flick it, or use ← →
  (a quarter hour each).
- The block's own switches are stamps beside the dial, marked on or off. In the loupe the hutong splash
  starts off; turning it on goes to 19:30. **details** on the card opens the full heat card.

`?loupe=0` opens the plain map with the slider (the keys below work in both).

## Keys and buttons

Every key also has a button on the page (on the plain map).

| Key or button | Does |
|---|---|
| `T` or **heat view** | switch between the drawing and the heat view (colours = how much hotter or cooler each surface is than the air; the legend's **show plain °C** button shows plain temperatures instead) |
| `H` / `Shift+H`, **+1 h** / **−1 h**, or the slider | move through the day, hour by hour |
| drag, mouse wheel | move around, zoom in and out |
| click a spot | a card with that spot's material, temperatures and sources |
| **terms** | a short glossary; underlined words open their own note |
| `B` (block 2) | swap the Before and After sides |
| `G` / `Shift+G` (block 3) | next / previous glass type |
| `W` / `A` (block 4) | wind lines / the water's effect on the air |
| `P` (block 5) | the 7 pm water splash on or off |
| `G` (block 6) | strokes showing the ground giving back its heat at night |
| `S` / `C` (block 7) | the midwinter shadows the buildings were spaced for / the air conditioners' heat |
| `I` / `U` (block 8) | water the pitch at 2 pm / mark surfaces hot enough to burn skin |
| `K` / `U` (block 9) | who is waiting in sun or shade / handrails and benches hot enough to burn |
| `W` / `O` (block 10) | the roofs residents painted white / the room under a metal roof |
| `C` / `L` (block 11) | the light street coating off / the water each surface uses |
| `Q` / `M` (block 12) | the heat given off by stone, crowd and stalls / close the market |

## The twelve blocks

Each line is what the block's own model shows (the numbers are the ones on its page).

| | Block | What it shows |
|---|---|---|
| <a href="https://yushengzhou.github.io/thermal-ink-atlas/cities/asphalt-park/index.html"><img src="media/blocks/asphalt-park.jpg" width="240" alt="Heat view of block 1"></a> | **1 · [Asphalt street vs pocket park](https://yushengzhou.github.io/thermal-ink-atlas/cities/asphalt-park/index.html)** | At 3 pm the old dark road is 64 °C and the park lawn 38 °C. At 11 pm the road is still 32 °C, while the lawn has cooled below the air. |
| <a href="https://yushengzhou.github.io/thermal-ink-atlas/cities/sponge-retrofit/index.html"><img src="media/blocks/sponge-retrofit.jpg" width="240" alt="Before and after view of block 2"></a> | **2 · [Sponge-city and cool-roof retrofit](https://yushengzhou.github.io/thermal-ink-atlas/cities/sponge-retrofit/index.html)** | A dark roof painted white is 48 °C instead of 67 °C at 3 pm. A light road coating cools the road by 2 degrees at noon, but people on it get 1 degree more radiant heat. |
| <a href="https://yushengzhou.github.io/thermal-ink-atlas/cities/glass-cbd/index.html"><img src="media/blocks/glass-cbd.jpg" width="240" alt="Heat view of block 3"></a> | **3 · [Glass towers and street canyons](https://yushengzhou.github.io/thermal-ink-atlas/cities/glass-cbd/index.html)** | Sun bounced off a glass tower puts 51 °C of radiant heat on a person in a patch of shade, against 40 °C in plain shade. |
| <a href="https://yushengzhou.github.io/thermal-ink-atlas/cities/waterfront/index.html"><img src="media/blocks/waterfront.jpg" width="240" alt="Heat view of block 4"></a> | **4 · [Waterfront and wind corridors](https://yushengzhou.github.io/thermal-ink-atlas/cities/waterfront/index.html)** | A street open to the river breeze is 56 °C at 3 pm, one behind the warehouses 67 °C. The river cools the air only within about 70 m. |
| <a href="https://yushengzhou.github.io/thermal-ink-atlas/cities/hutong/index.html"><img src="media/blocks/hutong.jpg" width="240" alt="Heat view of block 5"></a> | **5 · [Hutong lanes and courtyards](https://yushengzhou.github.io/thermal-ink-atlas/cities/hutong/index.html)** | Water splashed on the lanes at 7 pm leaves them 6 degrees cooler by 8 pm and 5 at 11 pm. Under the summer mat awning (天棚) the radiant heat on you is 49 °C, in the open courtyard sun 72 °C. |
| <a href="https://yushengzhou.github.io/thermal-ink-atlas/cities/parking/index.html"><img src="media/blocks/parking.jpg" width="240" alt="Heat view of block 6 at night"></a> | **6 · [Car park and old rail yard](https://yushengzhou.github.io/thermal-ink-atlas/cities/parking/index.html)** | Open asphalt is 63 °C at 3 pm and still 31 °C at 11 pm, about 2 degrees above the air as it gives back some of the day's heat. Under the solar canopy it is 36 °C at 3 pm; the metal sheds cool below the air by night. |
| <a href="https://yushengzhou.github.io/thermal-ink-atlas/cities/estate/index.html"><img src="media/blocks/estate.jpg" width="240" alt="Block 7 in the evening with air-conditioner plumes"></a> | **7 · [Older high-rise estate](https://yushengzhou.github.io/thermal-ink-atlas/cities/estate/index.html)** | The rows are spaced so that every ground-floor window gets at least two hours of midwinter sun; in July a slab's noon shadow reaches only 13 m into the 80 m courtyard. The air conditioners put about 43 W per m² of heat into the evening air (the midday sun gives about 1,000; shown, not felt). |
| <a href="https://yushengzhou.github.io/thermal-ink-atlas/cities/campus/index.html"><img src="media/blocks/campus.jpg" width="240" alt="Heat view of block 8"></a> | **8 · [School campus playground](https://yushengzhou.github.io/thermal-ink-atlas/cities/campus/index.html)** | Artificial turf is 68 °C at 3 pm, the grass next to it 38 °C. Rubber under a shade sail is 42 °C, in the sun 65 °C. Watering the pitch at 2 pm cools it 6 degrees, and only 4 half an hour later. |
| <a href="https://yushengzhou.github.io/thermal-ink-atlas/cities/busstop/index.html"><img src="media/blocks/busstop.jpg" width="240" alt="A bus stop in block 9"></a> | **9 · [Bus stops and footbridges](https://yushengzhou.github.io/thermal-ink-atlas/cities/busstop/index.html)** | In the shade of a metal bus shelter the radiant heat on you is 36 °C at 3 pm, at the kerb 70 °C; the shelter figure is likely too low, because the model leaves out the sunlit paving around it and the hot roof (a test puts it at about 45–51 °C, no better than tree shade). At 5 pm the low sun comes in from the side, where a west screen (43 °C) helps more than a bigger roof (53 °C). |
| <a href="https://yushengzhou.github.io/thermal-ink-atlas/cities/village/index.html"><img src="media/blocks/village.jpg" width="240" alt="Heat view of the metal roofs in block 10"></a> | **10 · [Urban village and informal edge](https://yushengzhou.github.io/thermal-ink-atlas/cities/village/index.html)** | Bare rusty iron roofs reach 71 °C at 3 pm, roofs the residents painted white 58 °C. At 10 pm the radiant heat in the 1.5–3 m lanes is still 34 °C, in the open square 29 °C. |
| <a href="https://yushengzhou.github.io/thermal-ink-atlas/cities/desert/index.html"><img src="media/blocks/desert.jpg" width="240" alt="Heat view of the shade sails in block 11"></a> | **11 · [Desert courtyard neighbourhood](https://yushengzhou.github.io/thermal-ink-atlas/cities/desert/index.html)** | Under the shade sails there is about 23 degrees less radiant heat on you than in the open sun (measured in Tempe: 14–20, so the model's sails are likely too good), in the arcade about 27. The watered lawn stays below the air but drinks about 6.5 litres per m² a day. |
| <a href="https://yushengzhou.github.io/thermal-ink-atlas/cities/nightmarket/index.html"><img src="media/blocks/nightmarket.jpg" width="240" alt="Heat view of the night market"></a> | **12 · [Night market street](https://yushengzhou.github.io/thermal-ink-atlas/cities/nightmarket/index.html)** | At 9 pm the granite still gives off about 100 W per m² of the day's heat (the midday sun gives about 1,000), and the radiant heat in the open square is 2 degrees below the air. Only next to a charcoal grill is it hot: up to 89 °C of radiant heat at 1 m. |

## The film

[![The film's poster frame: block 1 in the heat view at 3 pm](media/poster.jpg)](https://github.com/yushengzhou/thermal-ink-atlas/releases/download/v1.0.0/thermal-ink-atlas.mp4)

[`thermal-ink-atlas.mp4`](https://github.com/yushengzhou/thermal-ink-atlas/releases/download/v1.0.0/thermal-ink-atlas.mp4) (44 s, 1920×1080, H.264, 13.9 MB, an asset of release v1.0.0) was not screen-recorded:
`npm run film` asks the engine for each frame in turn, adds the captions, and encodes the frames in the browser.
Every number in a caption is read from the block's own model output.

## How the model works

Each block is a grid of 5 m cells on one clear heat-wave day. For every hour the engine works out where the
sun is, which cells it reaches past the buildings and trees (shade), and how much open sky each cell sees.
It then balances the energy at every surface: sunshine absorbed, heat radiated to the sky and the walls,
heat carried off by the air, heat soaked into and released from the ground, and water evaporating from grass,
ponds or wet paving. The result is the **surface temperature**. The heat view colours it against the air at that hour: blue is cooler than the air,
amber to deep red hotter, pale paper about the same; walls are not calculated and stay hatched grey. The "radiant heat on you"
numbers are the **mean radiant temperature** (Tmrt): all the sunshine and the heat from the surfaces around a
person, in one number. In the sun it runs far above the air temperature, because it counts the sunshine on
the body, not the air. It is not a weather app's "feels like" (which also takes in the air, humidity and
wind): a drop of 20 degrees in radiant heat feels like a much smaller drop. The **air temperature is held
fixed** to a heat-wave day curve, not simulated, so nothing in the atlas warms the air: crowds, cars and air
conditioners are shown, not felt.

## Honest limits

The model is simple on purpose, and it misses some published values. The misses are kept, not tuned away,
and each block's page states them on its cards. The full tables are in [`docs/sources.md`](docs/sources.md).

- Block 1: 7 of 19 values fall outside the literature ranges (for example sunlit asphalt a little too hot by
  day and a little too cool at 11 pm).
- Block 2: 3 of 6 acceptance bands and 2 of 4 literature comparisons fall outside (the road coating, the
  permeable pavers right after rain).
- Block 3: 11 of 45 checks fall outside (the reflection spots give more radiant heat than the studies found, and a deep street's
  shaded floor is too warm).
- Block 4: 6 of 34 checks fall outside (sheltered streets come out hotter than in the studies).
- Block 5: 4 of 26 checks fall outside (grey tile roofs and shaded lane floors too warm).
- Block 6: 6 of 8 bands met; missed: the shed roof's first hour after sunset, and the solar canopy's daily range.
- Block 7: 6 of 7 bands met; missed: how much warmer the shade gets as the sky view grows (a soft band).
- Block 8: 6 of 10 bands met; missed: the sport courts, the sail and tree shade on rubber, and the watered pitch.
- Block 9: 5 of 7 bands met; missed: the opal roof's cut, and the paving under a roof against the air. The shade
  under the thin metal shelter is likely too good: a person in the model sees only the ground at their feet and a
  mild roof underside; counting the sunlit paving around and the hot roof makes it no better than tree shade
  ([#28](https://github.com/yushengzhou/thermal-ink-atlas/issues/28)).
- Block 10: 6 of 8 bands met (5 independent of a calibration); missed: asbestos-cement roofs, and the lanes at noon.
- Block 11: 4 of 9 independent bands met; missed: sunlit gravel, the lawn's water, the sails and ramada,
  shade after sunset, and the coating's effect on people; band 7 is semi-constructed and missed.
- Block 12: 4 of 5 independent bands met; missed: the grill's heat at 3 m.

Known engine limits, each with an open issue:
[#20](https://github.com/yushengzhou/thermal-ink-atlas/issues/20) wind measurement height in the
convective coefficient;
[#24](https://github.com/yushengzhou/thermal-ink-atlas/issues/24) the sun's declination is about 0.2° off;
[#28](https://github.com/yushengzhou/thermal-ink-atlas/issues/28) the shared warm-wall term, heat loss
under thin layers, and a person who sees only the ground at their own spot;
[#30](https://github.com/yushengzhou/thermal-ink-atlas/issues/30) visual cues (north arrow, walkers,
morning colours);
[#31](https://github.com/yushengzhou/thermal-ink-atlas/issues/31) the retrofit's dry spells, water and upkeep.
Values not yet checked against a primary source are flagged *unverified* in `docs/sources.md` and on the cards.

## References

Temperatures come from a simple model fed with parameters from the literature, not from measurements. The
full list, grouped by block with DOIs and reading status, is
[`references.html`](https://yushengzhou.github.io/thermal-ink-atlas/references.html)
([source](references.html), generated by `npm run build`). The model, every parameter and its citation are in
[`docs/sources.md`](docs/sources.md).

Key sources per block:

- All blocks (model): Deardorff 1978 (force-restore); NOAA solar equations; Brutsaert 1975 (sky emissivity);
  Oke 1987/2017 (surface properties); Lindberg et al. 2008 (SOLWEIG, Tmrt).
- Block 1, `asphalt-park`: Pomerantz et al. 2000 (LBNL-43442); US EPA 2008 / 2012 heat-island compendium;
  Melnikov et al. 2022 (shade-seeking walkers).
- Block 2, `sponge-retrofit`: Santamouris 2014; Li, Harvey et al. 2013 (permeable pavements); Middel et al.
  2020 (reflective pavement); Ko et al. 2022; State Council 2015 sponge-city guideline.
- Block 3, `glass-cbd`: Oke 1981 (canyon geometry); Johansson 2006 (Fez); EnergyPlus window angular
  properties; Du et al. 2025 (Chengdu reflection zones); Speroni et al. 2022 (abstract only).
- Block 4, `waterfront`: Völker et al. 2013; Hathway & Sharples 2012 (secondary); Jacobs et al. 2020;
  Solcerova et al. 2019 (night pond); BoM apparent temperature (Steadman 1994).
- Block 5, `hutong`: Hendel et al. 2015 and 2016 (pavement watering, Paris); Takebayashi et al. 2023 (Kobe);
  Lin et al. 2019 (Harbin courtyards); Johansson 2006 (Fez); Deng Yunxiang, 天棚遮阴 (the mat awning).
- Block 6, `parking`: Golden et al. 2007 (PV canopy, Phoenix); Stempihar et al. 2012 (pavement thickness);
  Takebayashi & Moriyama 2009 (grass parking); Scott, Simpson & McPherson 1999 (lot trees); Vanos et al. 2018
  and McLaren, Null & Quinn 2005 (hot cars).
- Block 7, `estate`: GB 50180-2018 (the midwinter (大寒) sunlight rule; table values unverified); Lai, Maing & Ng 2017
  (Tmrt and sky view in shade, Hong Kong); Cai & Hu 2017 (paving vs grass, Wuhan); Mu et al. 2025 (condenser
  exhaust, Changsha); Bruelisauer et al. 2014 (condenser stacks, Singapore).
- Block 8, `campus`: Jim 2016 and 2017 (turf vs grass, Hong Kong); Singh et al. 2024 (review of 23 turf
  studies); Vanos et al. 2016 and 2017 (playgrounds, shade sails); Pfautsch et al. 2020 (school shade, New
  South Wales); McNitt et al. 2008 (watering turf); ISO 13732-1 via CENELEC Guide 29 (contact-burn limits;
  unverified).
- Block 9, `busstop`: Dzyuban et al. 2022 (Phoenix bus stops); Middel et al. 2021 (shade and Tmrt, Tempe);
  Lanza et al. 2025 (Houston stops, glass shelters); Chen et al. 2024 (covered walkway, Hong Kong); Hong Kong
  Highways Department BS/GN/047 (shelter guidance); a polycarbonate datasheet (transmission); ISO 13732-1 via
  CENELEC Guide 29. Most were read through the research brief and are flagged unverified.
- Block 10, `village`: Guo et al. (Pingshan traverses, Shenzhen); Wu et al. 2015/2017 and Yi et al. 2022
  (Shenzhen urban villages); Deng et al. 2023 (Guangzhou old blocks); Scott et al. 2017 (Nairobi);
  Tasgaonkar et al. 2022, Vellingiri et al. 2020 and Wilby et al. 2021 (rooms under metal roofs, cool roofs);
  Nutkiewicz et al. 2022; Ma et al. 2015 and Hess et al. 2018 (heat and mortality). Most were read through
  the research brief and are flagged unverified.
- Block 11, `desert`: NOAA NCEI climate normals and AZMET (the design day); Middel et al. 2021 and Middel &
  Krayenhoff 2019 (shade and Tmrt, Tempe); Colter et al. 2019 (ramadas and trees); the Phoenix cool-pavement
  pilot (2024) and Erell et al. 2014 (light paving); AZ1195 and AMWUA (lawn and tree water); Gober et al. 2010,
  Middel et al. 2014 and 2015 (water, landscaping, canopy); Vanos et al. 2022 and Huang et al. 2025 (misters);
  Maricopa County public health (heat deaths). Most were read through the research brief and are flagged
  unverified.
- Block 12, `nightmarket`: Central Weather Administration (Taiwan) climate normals 1991–2020, Taipei (the
  design evening); Yang & Zhao 2016 (pavements in a hot-humid city); Doulos, Santamouris & Livada 2004 (paving
  materials); ASHRAE Standard 55 and ISO 8996 (body heat of the crowd); Sailor (heat from human activity);
  Still and NSW Government guidance (crowd density); equipment vendors (grill and stall heat); Taipei City
  Government (Shilin Night Market). Reading status for each is in `references.html`.

## Development

```sh
npm ci
npm run build   # rebuilds docs/sources.md, references.html and the single-file pages
npm run build -- --readable   # the same pages uncompacted, for debugging (do not commit)
npm test        # unit tests and Playwright checks (what CI runs)
npm run film    # re-renders media/ (about a minute; not part of npm test or CI)
npm run film -- --check   # renders a few film frames twice and compares their hashes
```

`npm run film` drives the built pages in headless Chromium through their determinism contract
(`atlas.seek(frame, camera)` and the `?f`, `?cam`, `?thermal`, `?hour` query modes), draws the captions on a
canvas, encodes H.264 with WebCodecs and writes the MP4 with a small muxer in
[`scripts/film.mjs`](scripts/film.mjs); no ffmpeg is needed. Nothing in `media/` is used by the pages.

The film and the review screenshots are generated locally and not kept in git: `npm run film` writes
`media/thermal-ink-atlas.mp4` (the published copy is the [v1.0.0 release asset](https://github.com/yushengzhou/thermal-ink-atlas/releases/download/v1.0.0/thermal-ink-atlas.mp4)), and
`npm run screens` writes the review screenshots to `docs/media/` (both paths are in `.gitignore`).
The poster, the loop and the block stills in `media/` stay tracked because this README shows them.
`npm run check:links` checks every relative link and image in the README, CHANGELOG, `docs/*.md`,
`index.html` and `references.html`, and that the release URLs answer.

The built pages are compacted: [`scripts/minify.mjs`](scripts/minify.mjs) strips comments, indentation and blank
lines from the inlined code and compacts the inline CSS, leaving every string, template and regex literal and every
line break between statements as it was, and renames nothing (no minifier package; the build uses esbuild, a pinned
devDependency, only as a parser to check that the compacted code is the same program, and stops if it is not). The engine sources keep their
comments. `npm run build -- --readable` writes the pages uncompacted, exactly as the sources read, for debugging.

## Licence

MIT, see [`LICENSE`](LICENSE).

---

# 中文

[English](#thermal-ink-atlas) · **中文**

<p align="center">
  <a href="https://github.com/yushengzhou/thermal-ink-atlas/releases/download/v1.0.0/thermal-ink-atlas.mp4"><img src="media/poster.jpg" width="640" alt="宣传短片封面：街区 1 下午 3 点的热力视图"></a>
</p>

<p align="center">
  <b><a href="https://yushengzhou.github.io/thermal-ink-atlas/">打开在线图集</a></b> ·
  <b><a href="https://github.com/yushengzhou/thermal-ink-atlas/releases/download/v1.0.0/thermal-ink-atlas.mp4">观看 44 秒宣传短片</a></b> ·
  <a href="https://yushengzhou.github.io/thermal-ink-atlas/references.html">文献</a>
</p>

热墨城市图集用十二个手绘街区，展示热浪中的一天里城市哪里会变热、哪里能保持凉爽。
用一枚黄铜放大镜在墨线图上看热，在纸面日晷上拨动太阳，就能看到沥青、树荫、水面和夜晚各自的变化。

所有街区都是虚构的，并非真实地点。图中的温度由一个简化模型根据已发表的测量数据计算得出，并非实测。

## 怎么打开

- **在线：** <https://yushengzhou.github.io/thermal-ink-atlas/>，选一个街区即可。
- **离线：** 下载本仓库，双击任意 `cities/<街区>/index.html`（例如 `cities/asphalt-park/index.html`）。
  每个街区都是一个不到 500 KB 的独立文件，无需联网，也无需安装。

## 放大镜

每个街区打开时是一张黑白墨线图，上面有一枚放大镜。

- **镜片**里显示放大 1.15 倍的热力视图，颜色表示地表比气温高或低多少。地面比空气热的地方，墨线会微微扭动，
  还有细细的热气升起；两者都按同一个温差计算，地面凉下来后就会消失。
- **移动镜片**：拖动镜片或手柄，或者点一下地图让镜片跳过去。拖其它地方是平移地图（镜片跟着地图走）；操作卡片或日晷时镜片不动。
- 镜片旁的**卡片**写着准星下地表的温度、比气温高或低多少度，以及一条全天小曲线（点曲线可调时间）。
  改造街区还会显示改造前后的对比。按 **pin** 钉下这个点，连同当时的时刻和温度；之后卡片会把镜片处和最近一个图钉比较；时刻不同时，比较的是各自比气温高多少。
  最多三个图钉，点图钉可去掉。
- **三个淡淡的小点**分别标出模型算出的下午 3 点最烫、下午 3 点最凉、晚上 10 点仍比气温高得最多的地方。
  点小点会跳到那里和对应时刻，卡片会说明原因。
- 左下角的**日晷**用来拨时间：拖动太阳（6:00 到 23:00）、轻甩，或按 ← →（每次一刻钟）。
- 各街区自己的开关做成了日晷旁的印章，标明开或关。放大镜模式下胡同泼水默认关闭，打开后跳到 19:30。
  卡片上的 **details** 可打开完整的热力卡片。

`?loupe=0` 打开原来带滑块的平面地图（下面的按键两种模式都能用）。

## 按键与按钮

每个按键在页面上都有对应的按钮（平面地图模式下）。

| 按键或按钮 | 作用 |
|---|---|
| `T` 或 **heat view** | 在线描图和热力视图之间切换（颜色表示地表比气温高或低多少；图例上的 **show plain °C** 按钮可改看绝对温度） |
| `H` / `Shift+H`、**+1 h** / **−1 h** 或滑块 | 按小时前后移动时间 |
| 拖动、鼠标滚轮 | 平移、缩放 |
| 点击某处 | 弹出卡片：该处的材料、温度和文献来源 |
| **terms** | 简短术语表；带下划线的词可单独展开解释 |
| `B`（街区 2） | 交换改造前 / 改造后两侧 |
| `G` / `Shift+G`（街区 3） | 切换下一种 / 上一种玻璃 |
| `W` / `A`（街区 4） | 风线 / 水面对空气的影响 |
| `P`（街区 5） | 傍晚 7 点泼水：开或关 |
| `G`（街区 6） | 显示地面在夜里放热的笔触 |
| `S` / `C`（街区 7） | 楼距所依据的大寒日阴影 / 空调外机的排热 |
| `I` / `U`（街区 8） | 下午 2 点给球场浇水 / 标出烫到会灼伤皮肤的表面 |
| `K` / `U`（街区 9） | 候车的人站在阳光下还是阴影里 / 会烫伤人的扶手和座椅 |
| `W` / `O`（街区 10） | 居民刷白的屋顶 / 铁皮屋顶下的房间 |
| `C` / `L`（街区 11） | 去掉浅色路面涂层 / 每种地面的用水量 |
| `Q` / `M`（街区 12） | 石材、人群和摊位散发的热 / 收市 |

## 十二个街区

每行写的是该街区自身模型给出的结果（数字与页面上的一致）。

| | 街区 | 看点 |
|---|---|---|
| <a href="https://yushengzhou.github.io/thermal-ink-atlas/cities/asphalt-park/index.html"><img src="media/blocks/asphalt-park.jpg" width="240" alt="街区 1 热力视图"></a> | **1 · [沥青街道与口袋公园](https://yushengzhou.github.io/thermal-ink-atlas/cities/asphalt-park/index.html)** | 下午 3 点，老旧深色路面 64 °C，公园草地 38 °C。晚上 11 点路面仍有 32 °C，而草地已经凉到低于气温。 |
| <a href="https://yushengzhou.github.io/thermal-ink-atlas/cities/sponge-retrofit/index.html"><img src="media/blocks/sponge-retrofit.jpg" width="240" alt="街区 2 改造前后对比"></a> | **2 · [海绵城市与凉屋顶改造](https://yushengzhou.github.io/thermal-ink-atlas/cities/sponge-retrofit/index.html)** | 深色屋顶刷白后，下午 3 点从 67 °C 降到 48 °C。浅色路面涂层让中午的路面凉 2 度，路上行人身上受到的辐射热却多了 1 度。 |
| <a href="https://yushengzhou.github.io/thermal-ink-atlas/cities/glass-cbd/index.html"><img src="media/blocks/glass-cbd.jpg" width="240" alt="街区 3 热力视图"></a> | **3 · [玻璃塔楼与街道峡谷](https://yushengzhou.github.io/thermal-ink-atlas/cities/glass-cbd/index.html)** | 玻璃幕墙反射的阳光落进阴影里，站在那一片身上受到的辐射热约 51 °C，普通阴影只有 40 °C。 |
| <a href="https://yushengzhou.github.io/thermal-ink-atlas/cities/waterfront/index.html"><img src="media/blocks/waterfront.jpg" width="240" alt="街区 4 热力视图"></a> | **4 · [滨水区与通风廊道](https://yushengzhou.github.io/thermal-ink-atlas/cities/waterfront/index.html)** | 下午 3 点，迎着河风的街道 56 °C，仓库背后避风的街道 67 °C。河水只能让约 70 米以内的空气变凉。 |
| <a href="https://yushengzhou.github.io/thermal-ink-atlas/cities/hutong/index.html"><img src="media/blocks/hutong.jpg" width="240" alt="街区 5 热力视图"></a> | **5 · [胡同与四合院](https://yushengzhou.github.io/thermal-ink-atlas/cities/hutong/index.html)** | 傍晚 7 点往胡同泼水，到 8 点地面凉 6 度，到 11 点仍凉 5 度。天棚下身上受到的辐射热 49 °C，院子里晒太阳处 72 °C。 |
| <a href="https://yushengzhou.github.io/thermal-ink-atlas/cities/parking/index.html"><img src="media/blocks/parking.jpg" width="240" alt="街区 6 夜间热力视图"></a> | **6 · [停车场与废弃铁路货场](https://yushengzhou.github.io/thermal-ink-atlas/cities/parking/index.html)** | 露天沥青下午 3 点 63 °C，晚上 11 点仍有 31 °C，比气温高约 2 度，正把白天存下的一部分热放出来。光伏车棚下午 3 点 36 °C；铁皮棚夜里会凉到低于气温。 |
| <a href="https://yushengzhou.github.io/thermal-ink-atlas/cities/estate/index.html"><img src="media/blocks/estate.jpg" width="240" alt="街区 7 傍晚的空调排热"></a> | **7 · [老旧高层住宅小区](https://yushengzhou.github.io/thermal-ink-atlas/cities/estate/index.html)** | 楼距保证每个底层窗台在大寒日至少有两小时日照；而七月正午，板楼的影子只伸进 80 米宽的院子 13 米。空调外机在傍晚向空气排热，约每平方米 43 瓦（正午阳光约每平方米 1000 瓦；只显示，不计入辐射热）。 |
| <a href="https://yushengzhou.github.io/thermal-ink-atlas/cities/campus/index.html"><img src="media/blocks/campus.jpg" width="240" alt="街区 8 热力视图"></a> | **8 · [校园操场](https://yushengzhou.github.io/thermal-ink-atlas/cities/campus/index.html)** | 下午 3 点人造草坪 68 °C，旁边的真草地 38 °C。遮阳帆下的塑胶地面 42 °C，太阳下 65 °C。下午 2 点给球场浇水能凉 6 度，半小时后只剩 4 度。 |
| <a href="https://yushengzhou.github.io/thermal-ink-atlas/cities/busstop/index.html"><img src="media/blocks/busstop.jpg" width="240" alt="街区 9 的公交站"></a> | **9 · [公交站与人行天桥](https://yushengzhou.github.io/thermal-ink-atlas/cities/busstop/index.html)** | 下午 3 点，金属顶棚阴影下身上受到的辐射热 36 °C，路边 70 °C；顶棚下的数字很可能偏低，因为模型没算周围晒热的地面和发烫的顶棚（一项测试给出约 45–51 °C，并不比树荫好）。下午 5 点低角度的太阳从侧面照进来，这时西侧挡板（43 °C）比加大顶棚（53 °C）更管用。 |
| <a href="https://yushengzhou.github.io/thermal-ink-atlas/cities/village/index.html"><img src="media/blocks/village.jpg" width="240" alt="街区 10 铁皮屋顶的热力视图"></a> | **10 · [城中村与简易房边缘](https://yushengzhou.github.io/thermal-ink-atlas/cities/village/index.html)** | 下午 3 点，裸露的生锈铁皮屋顶达 71 °C，居民刷白的屋顶 58 °C。晚上 10 点，1.5–3 米宽的窄巷里身上受到的辐射热仍有 34 °C，开阔广场 29 °C。 |
| <a href="https://yushengzhou.github.io/thermal-ink-atlas/cities/desert/index.html"><img src="media/blocks/desert.jpg" width="240" alt="街区 11 遮阳帆的热力视图"></a> | **11 · [沙漠庭院街区](https://yushengzhou.github.io/thermal-ink-atlas/cities/desert/index.html)** | 遮阳帆下身上受到的辐射热比烈日下少约 23 度（坦佩实测为 14–20 度，模型的遮阳帆很可能偏好），拱廊下约 27 度。浇水的草坪温度低于气温，但每平方米每天要喝掉约 6.5 升水。 |
| <a href="https://yushengzhou.github.io/thermal-ink-atlas/cities/nightmarket/index.html"><img src="media/blocks/nightmarket.jpg" width="240" alt="夜市的热力视图"></a> | **12 · [夜市街道](https://yushengzhou.github.io/thermal-ink-atlas/cities/nightmarket/index.html)** | 晚上 9 点，花岗岩路面每平方米仍在放出约 100 瓦白天存下的热（正午阳光约 1000 瓦），开阔广场身上受到的辐射热比气温低 2 度。只有炭火烤炉旁才真正热：1 米处辐射热最高约 89 °C。 |

## 宣传短片

[`thermal-ink-atlas.mp4`](https://github.com/yushengzhou/thermal-ink-atlas/releases/download/v1.0.0/thermal-ink-atlas.mp4)（44 秒，1920×1080，H.264，13.9 MB，发布版 v1.0.0 的附件）不是录屏：
`npm run film` 逐帧向引擎要画面，叠加字幕，再在浏览器里编码。字幕里的每个数字都读自该街区自身的模型输出。

## 模型怎么算

每个街区是一张 5 米网格，模拟晴朗热浪中的一天。引擎逐小时算出太阳的位置、阳光越过楼房和树木能照到哪些格子（阴影），
以及每个格子能看到多少天空。然后在每个表面上做能量平衡：吸收的阳光、向天空和墙面辐射出去的热、被空气带走的热、
渗入地面又放出来的热，以及草地、水面或湿路面蒸发的水。结果就是 **地表温度**。热力视图拿它和当时的气温比：蓝色比气温凉，琥珀到深红比气温热，接近纸色表示和气温差不多；墙面没有计算，画成灰色斜线。
"身上受到的辐射热"指的是 **平均辐射温度**（Tmrt）：阳光和周围所有表面照到一个人身上的热，合成一个数字。在太阳下它远高于气温，因为它算的是照在身上的阳光，而不是周围的空气。它不是天气软件里的"体感温度"（那还要算上气温、湿度和风）：辐射热降 20 度，人感觉到的降幅要小得多。**气温是固定的**，按热浪日曲线给定、
不做模拟，所以图集里没有任何东西会让空气变热：人群、汽车和空调只显示出来，不计入辐射热。

## 局限与未达标项

模型刻意保持简单，有些结果与文献值对不上。这些偏差如实保留、没有调参掩盖，每个街区的页面也在卡片上写明。
完整表格见 [`docs/sources.md`](docs/sources.md)。

- 街区 1：19 个值中有 7 个超出文献范围（例如向阳沥青白天略热、晚上 11 点略凉）。
- 街区 2：6 个验收区间中 3 个、4 项文献对比中 2 项超出（路面涂层；雨后刚过时的透水铺装）。
- 街区 3：45 项检查中 11 项超出（反射光斑的辐射热比研究结果更高，深街道阴影下的地面偏热）。
- 街区 4：34 项检查中 6 项超出（避风街道比研究中更热）。
- 街区 5：26 项检查中 4 项超出（灰瓦屋顶和阴影中的巷道地面偏热）。
- 街区 6：8 个区间达标 6 个；未达标：日落后第一小时的铁皮棚降温，以及光伏车棚下的日温差。
- 街区 7：7 个区间达标 6 个；未达标：阴影里天空可视度增大时变热的幅度（软性区间）。
- 街区 8：10 个区间达标 6 个；未达标：球场硬地、遮阳帆和树荫下的塑胶地面、浇水后的球场。
- 街区 9：7 个区间达标 5 个；未达标：乳白顶棚的遮挡比例，以及顶棚下地面与气温之差。薄金属候车亭下的阴影很可能被高估：
  模型里的人只"看到"脚下的地面和不太热的顶棚底面；算上周围晒热的路面和发烫的顶棚，它并不比树荫好
  （[#28](https://github.com/yushengzhou/thermal-ink-atlas/issues/28)）。
- 街区 10：8 个区间达标 6 个（其中 5 个不依赖标定）；未达标：石棉瓦屋顶，以及正午的窄巷。
- 街区 11：9 个独立区间达标 4 个；未达标：向阳砾石地、草坪用水、遮阳帆与凉亭、日落后的阴影处、涂层对行人的影响；
  区间 7 属半构造性质，也未达标。
- 街区 12：5 个独立区间达标 4 个；未达标：烤炉 3 米处的热。

已知的引擎局限，各有对应的公开 issue：
[#20](https://github.com/yushengzhou/thermal-ink-atlas/issues/20) 对流换热系数中风速的测量高度；
[#24](https://github.com/yushengzhou/thermal-ink-atlas/issues/24) 太阳赤纬约有 0.2° 偏差；
[#28](https://github.com/yushengzhou/thermal-ink-atlas/issues/28) 共用的暖墙项、薄层底面的散热，以及人只"看到"自己脚下的地面；
[#30](https://github.com/yushengzhou/thermal-ink-atlas/issues/30) 视觉提示（指北针、行人、清晨配色）；
[#31](https://github.com/yushengzhou/thermal-ink-atlas/issues/31) 改造街区的干旱期、用水与养护。
尚未对照原始文献核实的数值，在 `docs/sources.md` 和卡片上都标为 *unverified*。

## 参考文献

温度来自一个以文献参数为输入的简化模型，而非实测。按街区分组、附 DOI 和阅读状态的完整文献列表见
[`references.html`](https://yushengzhou.github.io/thermal-ink-atlas/references.html)
（[源文件](references.html)，由 `npm run build` 生成）。模型、每个参数及其出处见 [`docs/sources.md`](docs/sources.md)。

各街区的主要文献：

- 所有街区（模型）：Deardorff 1978（force-restore 地表热传导）；NOAA 太阳位置公式；Brutsaert 1975（天空发射率）；
  Oke 1987/2017（地表参数）；Lindberg et al. 2008（SOLWEIG，平均辐射温度）。
- 街区 1 `asphalt-park`：Pomerantz et al. 2000（LBNL-43442）；US EPA 2008 / 2012 热岛手册；Melnikov et al. 2022（行人寻找阴凉）。
- 街区 2 `sponge-retrofit`：Santamouris 2014；Li, Harvey et al. 2013（透水路面）；Middel et al. 2020（反射路面）；
  Ko et al. 2022；国务院办公厅 2015 年海绵城市指导意见。
- 街区 3 `glass-cbd`：Oke 1981（街道峡谷几何）；Johansson 2006（菲斯）；EnergyPlus 玻璃角度特性；
  Du et al. 2025（成都反射区）；Speroni et al. 2022（仅摘要）。
- 街区 4 `waterfront`：Völker et al. 2013；Hathway & Sharples 2012（二手）；Jacobs et al. 2020；
  Solcerova et al. 2019（夜间池塘）；澳大利亚气象局体感温度（Steadman 1994）。
- 街区 5 `hutong`：Hendel et al. 2015、2016（巴黎路面洒水）；Takebayashi et al. 2023（神户）；
  Lin et al. 2019（哈尔滨院落）；Johansson 2006（菲斯）；邓云乡《天棚遮阴》。
- 街区 6 `parking`：Golden et al. 2007（凤凰城光伏车棚）；Stempihar et al. 2012（路面厚度）；
  Takebayashi & Moriyama 2009（植草停车场）；Scott, Simpson & McPherson 1999（停车场树木）；
  Vanos et al. 2018 与 McLaren, Null & Quinn 2005（车内高温）。
- 街区 7 `estate`：GB 50180-2018（大寒日照标准；表中数值未核实）；Lai, Maing & Ng 2017（香港阴影中的平均辐射温度与天空可视度）；
  Cai & Hu 2017（武汉铺地与草地）；Mu et al. 2025（长沙空调外机排风）；Bruelisauer et al. 2014（新加坡外机叠排）。
- 街区 8 `campus`：Jim 2016、2017（香港人造草与真草）；Singh et al. 2024（23 项人造草研究综述）；
  Vanos et al. 2016、2017（游乐场、遮阳帆）；Pfautsch et al. 2020（新南威尔士学校遮阴）；McNitt et al. 2008（人造草浇水）；
  经 CENELEC Guide 29 引用的 ISO 13732-1（接触灼伤限值；未核实）。
- 街区 9 `busstop`：Dzyuban et al. 2022（凤凰城公交站）；Middel et al. 2021（坦佩的遮阴与平均辐射温度）；
  Lanza et al. 2025（休斯敦公交站、玻璃候车亭）；Chen et al. 2024（香港有盖行人通道）；香港路政署 BS/GN/047（候车亭指引）；
  聚碳酸酯板材数据表（透射率）；经 CENELEC Guide 29 引用的 ISO 13732-1。多数经研究简报转引，标为未核实。
- 街区 10 `village`：Guo et al.（深圳坪山移动观测）；Wu et al. 2015/2017 与 Yi et al. 2022（深圳城中村）；
  Deng et al. 2023（广州老城区）；Scott et al. 2017（内罗毕）；Tasgaonkar et al. 2022、Vellingiri et al. 2020 与
  Wilby et al. 2021（铁皮屋顶下的房间、凉屋顶）；Nutkiewicz et al. 2022；Ma et al. 2015 与 Hess et al. 2018（高温与死亡率）。
  多数经研究简报转引，标为未核实。
- 街区 11 `desert`：NOAA NCEI 气候平均值与 AZMET（设计日）；Middel et al. 2021 与 Middel & Krayenhoff 2019（坦佩的遮阴与平均辐射温度）；
  Colter et al. 2019（凉亭与树木）；凤凰城凉爽路面试点（2024）与 Erell et al. 2014（浅色铺装）；AZ1195 与 AMWUA（草坪和树木用水）；
  Gober et al. 2010、Middel et al. 2014 与 2015（用水、绿化、树冠）；Vanos et al. 2022 与 Huang et al. 2025（喷雾降温）；
  马里科帕县公共卫生部门（高温死亡）。多数经研究简报转引，标为未核实。
- 街区 12 `nightmarket`：台湾气象部门的 1991–2020 台北站气候平均值（设计夜晚）；Yang & Zhao 2016（湿热城市的路面）；
  Doulos, Santamouris & Livada 2004（铺装材料）；ASHRAE Standard 55 与 ISO 8996（人群的人体散热）；Sailor（人为排热）；
  Still 与新南威尔士州政府指引（人群密度）；设备厂商资料（烤炉与摊位散热）；台北市政府（士林夜市）。各条阅读状态见 `references.html`。

## 开发

```sh
npm ci
npm run build   # 重新生成 docs/sources.md、references.html 和单文件页面
npm run build -- --readable   # 生成未压缩的同一批页面，便于调试（不要提交）
npm test        # 单元测试和 Playwright 检查（CI 运行的就是这些）
npm run film    # 重新渲染 media/（约一分钟；不属于 npm test，也不在 CI 中运行）
npm run film -- --check   # 把几帧画面渲染两次并比较哈希值
```

`npm run film` 在无头 Chromium 中通过页面的确定性接口（`atlas.seek(frame, camera)` 以及 `?f`、`?cam`、`?thermal`、`?hour`
查询参数）驱动已构建的页面，在画布上叠加字幕，用 WebCodecs 编码 H.264，再由 [`scripts/film.mjs`](scripts/film.mjs)
中一个小型封装器写成 MP4，无需 ffmpeg。页面本身不使用 `media/` 里的任何文件。

宣传短片和评审截图都在本地生成，不放进 git：`npm run film` 写出 `media/thermal-ink-atlas.mp4`
（发布的版本是 [v1.0.0 发布版附件](https://github.com/yushengzhou/thermal-ink-atlas/releases/download/v1.0.0/thermal-ink-atlas.mp4)），`npm run screens` 把评审截图写到 `docs/media/`
（两个路径都在 `.gitignore` 中）。`media/` 里的封面、循环动图和各街区截图仍然保留在仓库里，因为本 README 要显示它们。
`npm run check:links` 检查 README、CHANGELOG、`docs/*.md`、`index.html` 和 `references.html` 里的每个相对链接和图片，
并确认发布版链接可以访问。

构建出的页面是压缩过的：[`scripts/minify.mjs`](scripts/minify.mjs) 去掉内联代码里的注释、缩进和空行，并压缩内联 CSS；
所有字符串、模板和正则字面量以及语句之间的换行都原样保留，也不改任何标识符名（不用压缩工具；构建时只把固定版本的开发依赖 esbuild 当作解析器，确认压缩后的代码仍是同一个程序，否则构建失败）。引擎源码保留注释。
`npm run build -- --readable` 输出未压缩、与源码一致的页面，便于调试。

## 许可

MIT，见 [`LICENSE`](LICENSE)。
