"""Build offline playables with only their own scripts and art."""
from pathlib import Path
import base64
import html
import json
import subprocess
root=Path(__file__).resolve().parents[1]
src=root/'src'
template=(src/'trial.html').read_text()
scripts=(src/'games.js').read_text()
action_modes={'charge','pitch','football','runner','alien','prank'}
functions={'blitz':'blocks','sweets':'studioMatch','jelly':'studioMatch','sudoku':'studioSudoku','parking':'studioParking','numbers':'studioNumbers','gym':'studioGym','idle':'studioIdle','tidy':'studioTidy','pets':'tray','sheep':'tray','mice':'escapeGrid','capy':'escapeGrid'}
for line in (src/'catalog.txt').read_text().splitlines():
    number,title,source,mode,help_text=line.split('|')
    if mode=='words':
        continue
    engine=(src/'action.js').read_text() if mode in action_modes else ''
    fn='startAction' if mode in action_modes else functions.get(mode,mode)
    sprite_dir=src/'puzzle-art'/mode
    sprites={p.stem:'data:image/webp;base64,'+base64.b64encode(p.read_bytes()).decode() for p in sorted(sprite_dir.glob('*.webp'))}
    if fn.startswith('studio'):
        engine=(src/'studio.js').read_text()
    js='const PUZZLE_ART='+json.dumps(sprites)+';\n'+scripts+'\n'+engine+'\n'+fn+'();'
    js=subprocess.run([str(root/'node_modules/.bin/esbuild'),'--bundle','--minify','--target=es2020','--format=iife'],input=js,text=True,capture_output=True,check=True).stdout
    art=base64.b64encode((root/'assets'/f'{number}.webp').read_bytes()).decode()
    page=template
    for key,value in {'TITLE':html.escape(title),'HELP':html.escape(help_text),'MODE':mode,'ART':'data:image/webp;base64,'+art,'URL':'https://www.zymix.ai/en/download/','SCRIPT':js}.items():
        page=page.replace('@'+key+'@',value)
    name='blocks-10' if number=='10' else mode
    (root/'games'/f'{name}.html').write_text(page)
    assert len(page.encode())<=2_000_000, title
