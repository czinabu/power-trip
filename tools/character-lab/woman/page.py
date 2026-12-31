"""HER PAGE: the man's page (viewer/index.html) with her on it, alone or beside him. Neither picture she was measured from is on it.
page.py <viewer/index.html> <out.html>. Beside it go three.min.js, her.json (viewer/pack.py <her.blend> her.json 3), her-light.json (the same at 2) and him.json (his approved body at 2).
page.py <viewer/index.html> <out.html> moves: her light body first, with its moves, and doing them beside him. For that also her-moves.json and his-moves.json (viewer/pack.py <light-body.glb> <out.json>)."""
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
if sys.argv[3:] == ['moves']:
    swap("BODIES=[['Her',", "BODIES=[['Light body','her-moves.json'],['Round 1',"); swap("['Beside him','him.json']", "['Beside him','his-moves.json']"); swap('move the light round her. She', 'move the light round her. The light version for a game also walks, runs and swings a lightsaber, at full or slow speed. She')
    swap("if(i){pair.add(her,o);o=pair}", "if(i===2){pair.add(her,o);o=pair}"); swap("(on?.86:.5)", "(on===2?wide():.5)"); swap("ground.visible||on?.25", "ground.visible||on===2?.25"); swap("PAIR[i]", "PAIR[i]*far()", 2)
    # in a saber form they need more room beside each other
    swap("const PAIR=[-.44,.44],", "const far=()=>MOVES[move][0]==='Djem So'?2.4:1.05,wide=()=>MOVES[move][0]==='Djem So'?1.7:.95,PAIR=[-.44,.44],")
    swap("const mover=()=>", "const both=()=>on===2?[body[0],body[2]]:[mover()].filter(Boolean),mover=()=>"); swap("const o=mover();if(o){o.mixer.stopAllAction()", "const o=mover();for(const o of both()){o.mixer.stopAllAction()"); swap("last=t;o.mixer.setTime(time)}", "last=t;for(const p of both())p.mixer.setTime(time)}")
open(sys.argv[2], 'w').write(s); print(len(s))
