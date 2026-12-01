"""Pack one standalone HTML per lightweight game, with progress based on received bytes."""
import base64
import html
import json
from pathlib import Path
import subprocess

root = Path(__file__).resolve().parents[1]
src = root / 'src'
template = (src / 'trial.html').read_text()
scripts = '\n'.join((src / name).read_text() for name in (
    'level-share.js', 'presentation.js', 'games.js', 'campaign.js'))
themes = json.loads((src / 'themes.json').read_text())
action_modes = {'charge', 'pitch', 'football', 'runner', 'alien', 'prank'}
functions = {
    'blitz':'blocks', 'sweets':'studioMatch', 'jelly':'studioMatch',
    'sudoku':'studioSudoku', 'parking':'studioParking', 'numbers':'studioNumbers',
    'gym':'studioGym', 'idle':'studioIdle', 'tidy':'studioTidy', 'pets':'tray',
    'sheep':'tray', 'mice':'escapeGrid', 'capy':'escapeGrid'
}

def encoded(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')

def image(path):
    return 'data:image/webp;base64,' + encoded(path)

def stream_bundle(page, js):
    # Plain script-data elements are inert until all chunks arrive. No timer or
    # second network request is involved. Byte offsets include the inline art.
    js = js.replace('</script', '<\\/script')
    chunks = [js[i:i+12288] for i in range(0,len(js),12288)]
    marker = '__BYTE_PERCENT__'
    segments = [
        f'<script class="payload" type="application/octet-stream">{part}</script>'
        f'<script>document.getElementById("load-progress").value={marker}</script>'
        for part in chunks
    ]
    start = """<script>
      const program=document.createElement('script');
      const pieces=Array.from(document.querySelectorAll('.payload'));
      program.textContent=pieces.map(el=>el.textContent).join('');
      pieces.forEach(el=>el.remove());
      document.body.appendChild(program);
      const progress=document.getElementById('load-progress');
      progress.value=95;
      // Wait for visible DOM images to decode. Canvas scenes can decode their
      // first-frame assets through the same short readiness queue.
      Promise.all([...document.images].filter(im=>im.src).map(im=>im.decode?.().catch(()=>{}))
        .concat(window.firstFrameAssets||[])).then(()=>{
          progress.value=100;
          document.getElementById('boot').hidden=true;
      });
    </script>"""
    page=page.replace('@SCRIPT@',''.join(segments)+start)
    # Fixed-width numeric fields make offsets stable after substitution.
    parts=page.split(marker)
    total=sum(len(p.encode()) for p in parts)+3*(len(parts)-1)
    result=parts[0]
    offset=len(result.encode())
    for suffix in parts[1:]:
        result+=f'{min(90,round(90*offset/total)):3d}'+suffix
        offset+=3+len(suffix.encode())
    return result

for row in (src/'catalog.txt').read_text().splitlines():
    number,title,source,mode,help_text=row.split('|')
    if mode=='words':
        continue
    name=('blocks-10' if number=='10' else mode)+'.html'
    fn='startAction' if mode in action_modes else functions.get(mode,mode)
    engine=(src/'action.js').read_text() if mode in action_modes else ''
    if fn.startswith('studio'):
        engine=(src/'studio.js').read_text()
    sprites={p.stem:image(p) for p in sorted((src/'puzzle-art'/mode).glob('*.webp'))}
    audio={cue:encoded(src/'audio'/number/(cue+'.mp3')) for cue in ('move','win')}
    constants='\n'.join('const '+key+'='+json.dumps(value)+';' for key,value in {
        'PUZZLE_ART':sprites,'GAME_AUDIO':audio,'PAGE_FILE':name}.items())
    code='\n'.join([constants,scripts,engine,fn+'();'])
    js=subprocess.run([str(root/'node_modules/.bin/esbuild'),'--bundle','--minify',
                       '--target=es2020','--format=iife'],input=code,text=True,
                      capture_output=True,check=True).stdout
    scene=src/'scene-art'/f'{number}.webp'
    light,accent=themes[number]
    values={'TITLE':html.escape(title),'HELP':html.escape(help_text),'MODE':mode,
            'ICON':image(src/'game-icons'/f'{number}.webp'),
            'SCENE':'url('+image(scene)+')' if scene.is_file() else 'none',
            'LIGHT':light,'ACCENT':accent,'URL':'https://www.zymix.ai/en/download/'}
    page=template
    for key,value in values.items():
        page=page.replace('@'+key+'@',value)
    page=stream_bundle(page,js)
    assert len(page.encode()) <= 2_000_000, title
    (root/'games'/name).write_text(page)
