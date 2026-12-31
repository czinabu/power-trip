"""HER PAGE: the man's page (viewer/index.html) with her on it, alone or beside him. Neither picture she was measured from is on it.
page.py <viewer/index.html> <out.html>. Beside it go three.min.js, her.json (viewer/pack.py <her.blend> her.json 3), her-light.json (the same at 2) and him.json (his approved body at 2)."""
import sys
s = open(sys.argv[1]).read()
def swap(old, new, n=1): global s; assert s.count(old) == n, (s.count(old), old); s = s.replace(old, new)
a, b = s.index('<meta name="claude:search"'), s.index('<meta name="viewport"')
s = s[:a] + '<meta name="claude:search" content="A 3D viewer for a grey clay figure of an athletic adult woman in shorts and a sports top, a game hero\'s body. Drag to turn her, pinch or scroll to come closer, jump to front, back and side views and move the light round her. She can also be seen side by side with the man, at true scale.">\n' + s[b:]
swap('<title>Hero body</title>', '<title>Her body</title>'); swap('<h1>Hero body</h1>', '<h1>Her body</h1>'); swap('Drag to turn him, scroll', 'Drag to turn her, scroll'); swap('Turn the light round him', 'Turn the light round her'); swap('What he does', 'What she does')
a, b = s.index("BODIES=[["), s.index(",MOVES=[["); s = s[:a] + "BODIES=[['Her',matchMedia('(max-width:700px)').matches?'her-light.json':'her.json'],['Beside him','him.json']]" + s[b:]
# side by side: both turn on their own spot and stay next to each other whatever side they are seen from
swap("async function show(i){on=i;press();wait.hidden=false;try{const o=await get(i);if(on!==i)return;", "const PAIR=[-.44,.44],pair=new T.Group();\nasync function show(i){on=i;press();wait.hidden=false;try{let o=await get(i);const her=await get(0);if(on!==i)return;s.remove(pair);if(i){pair.add(her,o);o=pair}else o.position.set(0,0,0);")
swap("ground.visible=!!o&&i>0;key.angle=ground.visible?.25:.155;", "ground.visible=!!o&&i>0;key.angle=ground.visible||on?.25:.155;")
swap("const half=Math.max(1.0,.5*h/w)/zoom;", "const half=Math.max(1.0,(on?.86:.5)*h/w)/zoom;")
swap("const a=turn*D,b=tilt*D;", "const a=turn*D,b=tilt*D;pair.children.forEach((o,i)=>o.position.set(Math.cos(a)*PAIR[i],Math.sin(a)*PAIR[i],0));")
open(sys.argv[2], 'w').write(s); print(len(s))
