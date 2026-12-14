#!/usr/bin/env python3
"""Validación independiente de los modelos exportados (no usa nuestro código).

- trimesh: malla estanca, orientación coherente, una pieza, sin triángulos degenerados.
- lib3mf (biblioteca oficial del 3MF Consortium) en modo estricto: el 3MF se lee sin avisos
  y la malla es «manifold y orientada»; unidad = milímetros.
- PrusaSlicer (opcional, --laminar): el laminador acepta y lamina cada archivo.

Uso: python3 -I scripts/validar_modelos.py salida/modelos [--laminar]
Requisitos: pip install trimesh lib3mf networkx ; apt install prusa-slicer xvfb (para --laminar)
"""
import glob, json, os, re, subprocess, sys

import lib3mf
import trimesh


def validar_stl(ruta):
    m = trimesh.load(ruta, force="mesh")
    errores = []
    if not m.is_watertight: errores.append("no es estanca")
    if not m.is_winding_consistent: errores.append("orientación incoherente")
    if m.volume <= 0: errores.append("volumen no positivo (normales invertidas)")
    if len(m.split(only_watertight=False)) != 1: errores.append("más de una pieza")
    if int((m.area_faces < 1e-10).sum()): errores.append("triángulos degenerados")
    return errores, {"volumen": round(float(m.volume), 1), "medidas": [round(float(x), 2) for x in m.extents]}


def validar_3mf(ruta, w):
    modelo = w.CreateModel()
    lector = modelo.QueryReader("3mf")
    lector.SetStrictModeActive(True)
    lector.ReadFromFile(ruta)
    errores = []
    if lector.GetWarningCount(): errores.append(f"{lector.GetWarningCount()} avisos de lib3mf")
    if modelo.GetUnit() != lib3mf.ModelUnit.MilliMeter: errores.append("unidad distinta de mm")
    it = modelo.GetMeshObjects()
    n = 0
    while it.MoveNext():
        n += 1
        if not it.GetCurrentMeshObject().IsManifoldAndOriented(): errores.append("malla no manifold/orientada")
    if n != 1: errores.append(f"{n} objetos")
    return errores


def laminar(ruta):
    salida = ruta + ".gcode"
    p = subprocess.run(["xvfb-run", "-a", "prusa-slicer", "--export-gcode", "--info", ruta, "--output", salida],
                       capture_output=True, text=True, timeout=300)
    texto = p.stdout + p.stderr
    errores = []
    if p.returncode != 0 or not os.path.exists(salida): errores.append(f"PrusaSlicer falló ({p.returncode})")
    if "manifold = yes" not in texto: errores.append("PrusaSlicer: no manifold")
    if not re.search(r"number_of_parts =\s+1\b", texto): errores.append("PrusaSlicer: nº de partes ≠ 1")
    if os.path.exists(salida): os.remove(salida)
    return errores


def main():
    carpeta = sys.argv[1]
    con_laminador = "--laminar" in sys.argv
    w = lib3mf.get_wrapper()
    fallos = 0
    informe = {}
    for stl in sorted(glob.glob(os.path.join(carpeta, "*.stl"))):
        nombre = os.path.basename(stl)[:-4]
        errores, datos = validar_stl(stl)
        errores += validar_3mf(stl[:-4] + ".3mf", w)
        if con_laminador:
            errores += laminar(stl) + laminar(stl[:-4] + ".3mf")
        informe[nombre] = {"ok": not errores, "errores": errores, **datos}
        print(("OK   " if not errores else "FALLO") + f" {nombre} {datos} {'; '.join(errores)}")
        fallos += bool(errores)
    with open(os.path.join(carpeta, "validacion-externa.json"), "w") as f:
        json.dump(informe, f, indent=1, ensure_ascii=False)
    print(f"\n{len(informe) - fallos}/{len(informe)} modelos válidos" + (" (incluye laminado en PrusaSlicer)" if con_laminador else ""))
    sys.exit(1 if fallos or not informe else 0)


if __name__ == "__main__":
    main()
