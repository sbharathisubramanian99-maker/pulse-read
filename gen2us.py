# British to American spelling, as the model writes
AM=[("haem","hem"),("aemi","emi"),("aetiolog","etiolog"),("oedem","edem"),("oesoph","esoph"),("oestr","estr"),("anaesth","anesth"),("tumour","tumor"),("caec","cec"),("foet","fet"),("paediatr","pediatr"),("gynaec","gynec"),("colour","color"),("rrhoea","rrhea"),("pnoea","pnea"),("fibre","fiber"),("centre","center"),("litre","liter"),("metre","meter"),("sulph","sulf"),("faec","fec"),("goitre","goiter"),("isation","ization"),("ised ","ized "),("leucocyt","leukocyt"),("leucopen","leukopen"),("appendicectomy","appendectomy"),("caesar","cesar"),("behaviour","behavior"),("labour","labor"),("moult","molt"),("ageing","aging"),("defence","defense"),("orthopaed","orthoped"),("coeliac","celiac"),("diarrhoe","diarrhe"),("homoeo","homeo"),("manoeuv","maneuv"),("ulcerat","ulcerat")]
def us(t):
    for a,b in AM: t=t.replace(a,b)
    return t
