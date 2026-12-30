"""Busca candidatos de video por ejercicio y comprueba con oEmbed que existen y permiten insercion."""
import json,re,sys,time,urllib.parse,urllib.request
Q={
"sentadilla-barra":"sentadilla con barra","prensa":"prensa de piernas","hack":"sentadilla hack máquina","goblet":"sentadilla goblet mancuerna","sentadilla-libre":"sentadilla sin peso principiantes",
"peso-muerto":"peso muerto convencional","rumano-barra":"peso muerto rumano barra","rumano-mancuernas":"peso muerto rumano mancuernas","buenos-dias-banda":"buenos días con banda elástica","rumano-una-pierna":"peso muerto a una pierna sin peso",
"zancadas":"zancadas con mancuernas","bulgara":"sentadilla búlgara mancuernas","zancada-atras":"zancada hacia atrás sin peso","step-up":"step up subida al cajón",
"hip-thrust":"hip thrust barra","puente":"puente de glúteo suelo","puente-una":"puente de glúteo a una pierna","patada-polea":"patada de glúteo en polea",
"ext-cuadriceps":"extensión de cuádriceps máquina","pared":"sentadilla isométrica pared","curl-femoral":"curl femoral máquina","femoral-toalla":"curl femoral deslizante toalla suelo",
"press-banca":"press banca barra","press-mancuernas":"press de pecho con mancuernas banco plano","press-inclinado":"press inclinado con mancuernas","press-maquina":"press de pecho en máquina","flexiones":"flexiones de pecho","flexiones-rodillas":"flexiones con rodillas apoyadas","aperturas":"aperturas con mancuernas pecho","contractora":"contractora pecho pec deck",
"militar":"press militar barra de pie","hombro-mancuernas":"press de hombro mancuernas sentado","hombro-maquina":"press de hombro en máquina","pike":"flexiones pike hombro",
"laterales":"elevaciones laterales mancuernas","laterales-polea":"elevaciones laterales en polea","laterales-banda":"elevaciones laterales con banda elástica","face-pull":"face pull polea","pajaros":"pájaros con mancuernas deltoides posterior","ytw":"ejercicio YTW hombro en el suelo",
"remo-barra":"remo con barra inclinado","remo-mancuerna":"remo con mancuerna a una mano","remo-polea":"remo sentado en polea baja gironda","remo-maquina":"remo en máquina espalda","remo-banda":"remo con banda elástica","jalon":"jalón al pecho polea","dominadas":"dominadas","dominada-asistida":"dominadas asistidas máquina","jalon-banda":"jalón al pecho con banda elástica","superman":"ejercicio superman espalda suelo",
"curl-barra":"curl de bíceps con barra","curl-mancuernas":"curl de bíceps con mancuernas","martillo":"curl martillo","curl-polea":"curl de bíceps en polea baja","curl-banda":"curl de bíceps con banda elástica","curl-toalla":"curl bíceps con toalla en casa sin pesas",
"triceps-polea":"extensión de tríceps en polea","frances":"press francés mancuernas","triceps-cabeza":"extensión de tríceps sobre la cabeza mancuerna","fondos-silla":"fondos de tríceps en silla banco","triceps-banda":"extensión de tríceps con banda elástica",
"gemelo-maquina":"elevación de gemelos en máquina","gemelo-pie":"elevación de talones de pie gemelos",
"plancha":"plancha abdominal","plancha-lateral":"plancha lateral","crunch":"crunch abdominal","dead-bug":"dead bug ejercicio","elevacion-piernas":"elevación de piernas tumbado abdominales","crunch-polea":"crunch en polea alta",
"cinta":"caminar en cinta inclinada","bici":"bicicleta estática ajustar postura","ergometro":"remo ergómetro","jacks":"jumping jacks","marcha":"marcha en el sitio rodillas altas bajo impacto","climbers":"mountain climbers escaladores","burpees":"burpees"}
def get(u):
    r=urllib.request.Request(u,headers={"User-Agent":"Mozilla/5.0","Accept-Language":"es-ES,es"})
    return urllib.request.urlopen(r,timeout=20).read().decode("utf8","replace")
def main(out):
    res={}
    for k,q in Q.items():
        res[k]=[]
        try: h=get("https://www.youtube.com/results?hl=es&gl=ES&search_query="+urllib.parse.quote("cómo hacer "+q+" técnica correcta"))
        except Exception as e: print(k,"ERR",e); continue
        seen=[]
        for m in re.finditer(r'"videoRenderer":\{"videoId":"([\w-]{11})"(.{0,6000})',h):
            if m[1] in seen: continue
            seen.append(m[1]); L=re.search(r'"lengthText".*?"simpleText":"([\d:]+)"',m[2])
            try: o=json.loads(get("https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v="+m[1]))
            except Exception: continue
            res[k].append([m[1],L[1] if L else "?",o["title"],o["author_name"]])
            if len(res[k])>=5: break
        print("#",k)
        for r in res[k]: print("  ",*r,sep=" | ")
        time.sleep(.5)
    json.dump(res,open(out,"w"),ensure_ascii=False,indent=1)
if __name__=="__main__": main(sys.argv[1])
