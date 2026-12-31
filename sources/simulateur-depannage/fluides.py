"""Écrit simulateur-depannage/fluides.js : pressions de bulle et de rosée (bar absolus) tous les 5 °C, de -60 à +75 °C.

Usage : py -3.14 sources/simulateur-depannage/fluides.py      (il faut CoolProp)
"""
import itertools
import json
from pathlib import Path

import CoolProp as CP
import CoolProp.CoolProp as C

FLUIDES = {  # composition en masse
    "R134a": {"R134a": 1},
    "R513A": {"R1234yf": .56, "R134a": .44},
    "R448A": {"R32": .26, "R125": .26, "R1234yf": .20, "R134a": .21, "R1234zeE": .07},
    "R449A": {"R32": .243, "R125": .247, "R1234yf": .253, "R134a": .257},
    "R404A": {"R125": .44, "R143a": .52, "R134a": .04},
}
T = list(range(-60, 76, 5))


def etat(comp):
    noms = list(comp)
    for a, b in itertools.combinations(noms, 2):
        try:
            CP.AbstractState("HEOS", f"{a}&{b}")
        except ValueError:  # interaction inconnue : règle simple
            C.apply_simple_mixing_rule(C.get_fluid_param_string(a, "CAS"), C.get_fluid_param_string(b, "CAS"), "Lorentz-Berthelot")
    s = CP.AbstractState("HEOS", "&".join(noms))
    if len(noms) > 1:
        n = [comp[k] / C.PropsSI("M", k) for k in noms]
        s.set_mole_fractions([x / sum(n) for x in n])
    return s


def p(s, q, t):
    try:
        s.update(CP.QT_INPUTS, q, t + 273.15)
        return round(s.p() / 1e5, 4)
    except ValueError:
        return None  # au-dessus du point critique


tables = {}
for nom, comp in FLUIDES.items():
    s = etat(comp)
    b, r = [p(s, 0, t) for t in T], [p(s, 1, t) for t in T]
    fin = next((i for i in range(len(T)) if b[i] is None or r[i] is None), len(T))
    tables[nom] = {"bulle": b[:fin], "rosee": r[:fin]}
    print(nom, T[fin - 1], b[:fin][-1], [round(b[i] - r[i], 2) for i in (10, 20)])
sortie = Path(__file__).parents[2] / "simulateur-depannage/fluides.js"
sortie.write_text("// Écrit par sources/simulateur-depannage/fluides.py : ne pas modifier à la main. Pressions absolues en bar, tous les 5 °C depuis -60 °C.\n"
                  "const TABLES_FLUIDES = {\n" + "".join(f"  {k}: {json.dumps(v, separators=(',', ':'))},\n" for k, v in tables.items()) + "};\n"
                  "if (typeof module !== 'undefined') module.exports = TABLES_FLUIDES;\n", encoding="utf-8")
