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
    for old,new in [('注册解锁完整版','下载完整版'),('注册 ZYMIX','下载 ZYMIX'),('注册后','下载后'),('保存通关结果退出','返回游戏列表')]:
        code = code.replace(escaped(old),escaped(new))
    levels=json.loads((root/'src/wordlink-levels.json').read_text())
    extension=(root/'src/wordlink-web.js').read_text().strip()
    marker='e.prototype.fitScreen=function()'
    assert code.count(marker)==1
    # The compiled class defines its methods in a comma expression. Install the
    # browser overrides after those it replaces, before Cocos registers the class.
    code=code.replace(marker,'('+extension+')(e,s,'+json.dumps([r['board'] for r in levels])+'),'+marker)
    module.write_text(code)
    index = build / "index.html"
    html = index.read_text().replace('window.boot();','cc.view._maxPixelRatio=3;window.boot();')
    html = html.replace('</head>','<style>html,body{overflow:hidden;overscroll-behavior:none}#GameCanvas{touch-action:none}</style></head>')
    html = html.replace('</body>',f'''<nav style="position:fixed;bottom:max(4px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:100;white-space:nowrap;font:600 13px system-ui;background:#fff;border-radius:20px;padding:5px 12px"><a href="../index.html">‹ Arcade</a>　<select aria-label="选择关卡" id="word-level" style="font:inherit;border:0"></select>　<a href="{url}">Download ZYMIX ↗</a></nav></body>''')
    index.write_text(html)
    packer=project/'packages/playable-ad-packer/lib/packer.js'
    subprocess.run(['node','-e',"require(process.argv[1]).pack(process.argv[2], process.argv[3], {title:'Word Link Puzzle',iosUrl:process.argv[4],androidUrl:process.argv[4]})",str(packer),str(build),str(root/'games/words.html'),url],check=True)
