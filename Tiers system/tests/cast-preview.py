from pathlib import Path
import base64,json
p=Path(__file__).resolve().parents[1]
src=p/'src/cast'
art=['data:image/png;base64,'+base64.b64encode((p.parent/'Logos'/f).read_bytes()).decode() for f in ('eu-15.png','mena-01.png')]
html=(src/'index.html').read_text().replace("script-src 'self'","script-src 'unsafe-inline'").replace('<link rel="stylesheet" href="cast.css">','<style>'+(src/'cast.css').read_text().replace('media/','Tiers%20system/src/cast/media/')+'''
body{background:#242d38;color:white;font:16px "Segoe UI",sans-serif}#panel{position:absolute;top:44%;left:50%;transform:translate(-50%,-50%);margin:0;width:min(760px,88%);line-height:1.55}h1{font-size:24px;letter-spacing:1px}p{color:#c8d3df}button{background:#141c25;color:white;border:1px solid #536478;padding:10px 16px;font:bold 15px "Segoe UI",sans-serif;cursor:pointer;margin:0 6px 6px 0}button:hover{border-color:white}
</style>''')
html=html[:html.index('<script src="model.js">')]+'''<div id="panel"><h1>IRL DEPTH &nbsp; / &nbsp; BROADCAST TEST</h1>
<p>Choose Stoppage to see the club names and regional seeds. Resume play to bring back the abbreviations. The example uses simulated telemetry and fictional players.</p>'''+''.join('<button data-op="'+op+'">'+text+'</button>' for op,text in [('rlcs','Club Kick-Off'),('qual','EWC Qualifier'),('ewc','EWC'),('replay','Replay'),('pause','Stoppage'),('play','Resume play'),('goal','Goal'),('save','Save'),('epic','Epic save'),('demo','Double demo'),('ot','Toggle OT'),('swap','Swap clubs'),('region','Toggle regional seeds')])+'''</div><script>const demoArt='''+json.dumps(art)+';\n'+'\n'.join((src/f).read_text() for f in ['model.js','view.js','preview.js'])+'</script></body></html>'
(p.parent/'Scoreboard-Preview.html').write_text(html)
