"""将 WordLinkPuzzle 已构建的三关 Cocos 场景打成独立网页。"""
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
project = Path(sys.argv[1])
url = "https://www.zymix.ai/en/download/"
with tempfile.TemporaryDirectory() as temp:
    build = Path(temp) / "web-mobile"
    shutil.copytree(project / "build/web-mobile", build)
    # Overlay the actual project's splash logo, background, CSS and boot sequence.
    shutil.copytree(project / 'build-templates/web-mobile', build, dirs_exist_ok=True)
    module = build / "assets/main/index.js"
    code = module.read_text()
    first = code.index("ZymixBridge:[function")
    last = code.index("ZymixPopup:[function", first)
    code = code[:first] + """ZymixBridge:[function(require,module,api){
    let used=0;
    api.setTestRegisterUI=api.track=function(){};
    api.isRegistered=function(){return true};
    api.register=function(){location.assign('%s');return Promise.resolve(false)};
    api.exitTrial=function(){location.assign('../index.html')};
    api.getReviveUsed=function(){return used};
    api.addReviveUsed=function(){used++};
    },{}],""" % url + code[last:]
    def escaped(text):
        return json.dumps(text,ensure_ascii=True)[1:-1]
    # LocalizedLabel stores dataID in scene JSON and looks it up in the compiled
    # dictionaries. Rewrite both, including Terser's Latin-1 middle-dot escape.
    replacements = [
        ('免费试玩中 · 注册 ', '点击下载 '), (' 解锁完整版', ' 畅玩完整版'),
        ('注册解锁完整版', '下载完整版'),
        ('保存通关结果退出', '返回游戏列表'), ('注册 ZYMIX', '下载 ZYMIX'),
        ('注册后', '下载后'), ('注册获取提示卡','下载完整版'), ('注册以继续游戏','下载完整版'),
        ('Free trial · Join ', 'Download '), (' for more', ' to play more'),
        ('Sign up for ZYMIX','Download ZYMIX'), ('Sign Up for ZYMIX','Download ZYMIX'),
        ('Sign up to get hint cards','Download the full game'), ('Sign up to keep playing','Download the full game'),
        ('Log In','Download'), ('登录','下载'),
    ]
    def web_copy(text):
        for old,new in replacements:
            text=text.replace(old,new)
            for encoded in {escaped(old),escaped(old).replace(r'\u00b7',r'\xb7')}:
                text=text.replace(encoded,escaped(new))
        return text
    code=web_copy(code)
    for asset in (build/'assets/main/import').rglob('*.json'):
        original=asset.read_text()
        updated=web_copy(original).replace('"试玩版"', '"下载"')
        if original!=updated:
            json.loads(updated)
            asset.write_text(updated)
    levels=json.loads((root/'src/wordlink-levels.json').read_text())
    extension=(root/'src/wordlink-web.js').read_text().strip()
    marker='e.prototype.fitScreen=function()'
    assert code.count(marker)==1
    # The compiled class defines its methods in a comma expression. Install the
    # browser overrides after those it replaces, before Cocos registers the class.
    code=code.replace(marker,'('+extension+')(e,s,'+json.dumps([r['board'] for r in levels])+'),'+marker)
    module.write_text(code)
    index = build / "index.html"
    html = index.read_text()
    html = html.replace('</head>','<style>html,body{overflow:hidden;overscroll-behavior:none}#GameCanvas{touch-action:none}</style></head>')
    html = html.replace('</body>',f'''<nav style="position:fixed;bottom:max(4px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:100;white-space:nowrap;font:600 13px system-ui;background:#fff;border-radius:20px;padding:5px 12px"><a href="../index.html">‹ Arcade</a>　<select aria-label="选择关卡" id="word-level" style="font:inherit;border:0"></select>　<button id="level-share" style="font:inherit;border:0;background:transparent">分享</button>　<a href="{url}">Download ZYMIX ↗</a></nav><dialog id="share-panel"><label>本关链接 <input type="url" readonly></label><button type="button">关闭</button></dialog><script>{(root/'src/level-share.js').read_text()};installLevelShare(document.querySelector('#level-share'),()=>Number(document.querySelector('#word-level').value)+1,'https://yuojsa.github.io/zymix-playable-arcade/games/words.html');</script></body>''')
    index.write_text(html)
    packer=project/'packages/playable-ad-packer/lib/packer.js'
    subprocess.run(['node','-e',"require(process.argv[1]).pack(process.argv[2], process.argv[3], {title:'Word Link Puzzle',iosUrl:process.argv[4],androidUrl:process.argv[4]})",str(packer),str(build),str(root/'games/words.html'),url],check=True)
