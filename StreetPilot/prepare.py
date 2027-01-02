"""Package the pinned standalone browser edition; no geometry or AI regeneration."""
from pathlib import Path
from hashlib import sha1
from base64 import b64decode
import gzip,sys
s=Path(sys.argv[1]).read_bytes()
assert sha1(b'blob '+str(len(s)).encode()+b'\0'+s).hexdigest()=='b8cffec52bca46b46e6fe8ae9d995fc2f281e73c', 'Unexpected Play.html version'
page=s.decode()
packed=b64decode(page.split('id="payload"')[1].split('>')[1].split('<')[0])
assert b'Biswa Bangla Gate' in gzip.decompress(packed)
out=Path("dist");out.mkdir(exist_ok=True)
# Activate existing city chunks on the CPU path too. Keep the GPU path identical.
game=gzip.decompress(packed)
for old,new in [
    (b'aA=Lt(w,A,B,A?{}:', b'aA=Lt(w,!1,A||B,A?{}:'),
    (b'B4=new ZQ(_0)', b'B4=new (window.cityCanvas(ZQ))(_0)')]:
    assert game.count(old)==1
    game=game.replace(old,new)
from hooks import adapt
game=adapt(game.decode()).encode()
(out/'newtown.bin').write_bytes(gzip.compress(game,6,mtime=0))
page=page.split('<div id="boot"')[0]
page=page.replace('<title>Neighbourhood | Shukhobrishti · Home</title>', '<title>New Town · Neighbourhood</title><meta name="description" content="Explore New Town and Shukhobrishti in a 3D game. Walk, drive, find a route or try a mini-game."><link rel="icon" href="data:,">')
page=page.replace('</head>','<link rel="stylesheet" href="play.css"></head>')
page=page.replace('<h2>Shukhobrishti</h2>', '<h2>New Town</h2>')
page=page.replace('title="map3d 3D Aerial City Explorer (V)"','title="Aerial view (V)"')
page=page.replace('Switch to map3d 3D Aerial City Explorer','Explore in 3D').replace('>Go here</button>', '>Fast travel</button>')
page=page.replace('>NT</button>', '>City</button>')
page=page.replace('<div id="rbxTopbar"', '''<button type="button" id="keyGuide" aria-label="Show controls">
 <span><kbd>WASD</kbd> Move</span><span><kbd>Drag</kbd> Look</span><span><kbd>Shift</kbd> Run</span><span><kbd>Space</kbd> Jump</span><span><kbd>E</kbd> Use</span>
</button>
<div id="rbxTopbar"''')
page=page.replace('<button id="cityMore"','''<button type="button" class="rbx-pill" id="helpKeys" title="Controls (?)">Controls</button>
  <button id="cityMore"''')
page=page.replace(' <button id="homeBtn"', ''' <button id="editStart" type="button">Avatar &amp; starting point</button>
 <button id="drawerHelp" type="button">Controls<kbd>?</kbd></button>
 <button id="homeBtn"''')
page=page.replace('<details><summary>Game controls</summary>', '<div id="extras"></div><details hidden><summary>Game controls</summary>')
page=page.replace('</details>\n</aside>\n<div id="stageHud"', '''</details>
 <p class="soloInfo">Solo edition · Other residents are simulated. Live chat and calls aren’t connected.</p>
 <a class="sourceLink" target="_blank" rel="noopener" href="https://github.com/ayan090912-ux/sapoorji-blox-/tree/cd3564f22bc97bda18b1dfedf4a6d36d79f82872">Map, art credits &amp; source</a>
</aside>
<div id="stageHud"''')
page=page.replace('<option value="low">Smooth · mobile</option>', '<option value="low">Low · mobile</option><option value="medium">Medium · balanced</option>')
page=page.replace('<button id="editStart"', '<button id="tourLink" type="button">Spandan walk <kbd>30 s</kbd></button><button id="editStart"')
page+=''' 
<dialog id="playHelp" aria-labelledby="helpTitle">
 <header><h2 id="helpTitle">Controls</h2><button id="dismissHelp" aria-label="Close controls" type="button" autofocus>×</button></header>
 <div class="helpContent">
 <div class="touchHelp">Move with the left stick. Drag the scene to look around, pinch to zoom, and tap the right buttons to sprint, jump or interact.</div>
 <dl>
   <dt>Move / drive</dt><dd><kbd>W A S D</kbd> or arrows</dd>
   <dt>Look / zoom</dt><dd>Drag / scroll</dd>
   <dt>Sprint</dt><dd>Hold <kbd>Shift</kbd></dd>
   <dt>Jump / double jump</dt><dd><kbd>Space</kbd> once / twice</dd>
   <dt>Use / ride / park</dt><dd><kbd>E</kbd></dd>
   <dt>Map / aerial view</dt><dd><kbd>M</kbd> / <kbd>V</kbd></dd>
   <dt>First person</dt><dd><kbd>P</kbd></dd>
   <dt>Wave / consume</dt><dd><kbd>F</kbd> / <kbd>C</kbd></dd>
   <dt>Hide interface</dt><dd><kbd>H</kbd></dd>
   <dt>Menu / back</dt><dd><kbd>Esc</kbd></dd>
 </dl>
 <p>Tap the minimap or open <strong>Map</strong>. Search for a place, select it and choose <strong>Route</strong> to follow directions. <strong>Fast travel</strong> moves you there instead.</p>
 <label id="stickChoice"><input id="useStick" type="checkbox"> Show on-screen controls</label>
 <button id="returnToGame" type="button">Back to game</button>
 </div>
</dialog>
<div id="boot" role="status">
 <div><h1>New Town</h1><progress max="100" id="loadingBar" value="0"></progress>
 <span id="loadText">Loading the city…</span><button type="button" id="retry" hidden>Try again</button></div>
</div>
<script src="district.js"></script><script src="street.js"></script><script src="canvas.js"></script><script src="play.js"></script></body></html>
'''
(out/'index.html').write_text(page)
