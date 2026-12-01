"""Generate the static catalog after editing src/catalog.txt."""
from html import escape
from pathlib import Path
import json

root = Path(__file__).resolve().parent.parent
lines = (root / 'src/catalog.txt').read_text().splitlines()
groups = {
    'Sports': {'pitch', 'football'},
    'Arcade': {'charge', 'runner', 'prank', 'alien'},
    'Management': {'idle', 'gym'},
}
features = {
    'capy': 'Untangle a pool of capybaras. Spot the open water and send each swimmer on its way.',
    'words': 'Trace a path around the letter wheel and uncover the hidden words.',
    'runner': 'Pick a lane and help a husky weave past barriers on a city sprint.',
}
rows = []
for line in lines:
    num, title, source, mode, hint = line.split('|')
    genre = next((name for name, modes in groups.items() if mode in modes), 'Puzzle')
    slug = 'blocks-10' if num == '10' else mode
    rows.append(dict(num=num, title=title, genre=genre, mode=mode,
                     url=f'games/{slug}.html', art=f'assets/{num}.webp'))
cards = []
for r in rows:
    title = escape(r['title'])
    cards.append(f"""<a class="game-card" data-group="{r['genre']}" href="{r['url']}"><div class="art"><img src="{r['art']}" width="600" height="360" loading="lazy" decoding="async" alt=""><span class="play-dot" aria-hidden="true">▶</span></div><h3>{title}</h3><span class="genre">{r['genre']}</span></a>""")
featured = [dict(next(r for r in rows if r['mode'] == key), desc=value)
            for key, value in features.items()]
first = featured[0]
download = 'https://www.zymix.ai/en/download/'
filters = ''.join(f'<button type="button" data-filter="{name}" aria-pressed="{str(i==0).lower()}">{name if i else "All games"}</button>' for i, name in enumerate(['All','Puzzle','Arcade','Sports','Management']))
html = f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#faf9ff"><meta name="description" content="Play bite-size puzzle, arcade, sports and management games in your browser. Discover the full games on ZYMIX."><title>ZYMIX Arcade · Play mini games</title><link rel="icon" href="assets/zymix.png"><link rel="preload" as="font" type="font/ttf" href="assets/fonts/barlow-condensed-extra-bold.ttf" crossorigin><link rel="stylesheet" href="arcade.css?v=2"></head><body>
<a href="#library" class="skip">Skip to games</a><header class="top"><div class="wrap nav"><a class="brand" href="./" aria-label="ZYMIX Arcade home"><img src="assets/zymix.png" alt="" width="42" height="42"><span>ZYMIX <i>Arcade</i></span></a><a class="download" href="{download}">Download ZYMIX <span aria-hidden="true">↗</span></a></div></header>
<main class="wrap"><section class="feature" aria-label="Featured games"><div class="feature-copy"><div class="feature-kicker"><span class="signal" aria-hidden="true"></span>Featured game</div><h1 id="feature-title">{first['title']}</h1><p id="feature-description">{first['desc']}</p><a id="feature-play" class="launch" href="{first['url']}"><span aria-hidden="true">▶</span> Play now</a></div>
<div class="feature-display"><div class="console"><a class="screen" id="feature-screen" href="{first['url']}" aria-label="Play {first['title']}"><img id="feature-art" src="{first['art']}" width="720" height="432" alt="" fetchpriority="high"></a><div class="hardware"><div class="speakers" aria-hidden="true"></div><div class="channel" aria-label="Select featured game">""" + ''.join(f'<button type="button" data-feature="{i}" aria-label="Feature {escape(r["title"])}" aria-pressed="{str(i==0).lower()}"><span></span></button>' for i,r in enumerate(featured)) + f"""</div><div class="hardware-buttons"><button type="button" id="previous" aria-label="Previous featured game">‹</button><button type="button" id="next" aria-label="Next featured game">›</button></div></div></div></div></section>
<section id="library" aria-labelledby="library-title"><div class="list-head"><h2 id="library-title">Game library</h2><span id="count" aria-live="polite">{len(rows)} games</span></div><nav class="filters" aria-label="Filter games by genre">{filters}</nav><div class="cards">{''.join(cards)}</div></section></main><footer><div class="wrap"><a class="brand" href="./"><img src="assets/zymix.png" alt="" width="32" height="32"><span>ZYMIX <i>Arcade</i></span></a><a href="#library">Back to games ↑</a></div></footer>
<script id="features" type="application/json">{json.dumps(featured,ensure_ascii=False)}</script><script src="arcade.js?v=2" defer></script></body></html>"""
(root / 'index.html').write_text(html)
