#!/usr/bin/env python3
"""Validación independiente de los modelos exportados (no usa nuestro código).

- trimesh: malla estanca, orientación coherente, número de piezas esperado, sin triángulos degenerados.
- OBJ: las mismas comprobaciones con trimesh, y mismo volumen y medidas que el STL.
- lib3mf (biblioteca oficial del 3MF Consortium) en modo estricto: el 3MF se lee sin avisos
  y la malla es «manifold y orientada»; unidad = milímetros.
- 3MF a dos colores (*-2c.3mf): dos mallas estancas sin solaparse agrupadas en un objeto.
- PrusaSlicer (opcional, --laminar): el laminador acepta y lamina cada archivo.

Uso: python3 -I scripts/validar_modelos.py salida/modelos [--laminar]
Requisitos: pip install trimesh lib3mf networkx manifold3d ; apt install prusa-slicer xvfb (para --laminar)
"""
import glob, json, os, re, subprocess, sys

import lib3mf
import trimesh


def piezas_esperadas(ruta):
    """Una pieza, salvo que el nombre del modelo diga otra cosa: «…-2p.stl», «…-3p-2c.3mf»."""
    m = re.search(r"-(\d)p(?:-2c)?\.\w+$", ruta)
    return int(m.group(1)) if m else 1


def validar_malla(ruta):
    m = trimesh.load(ruta, force="mesh")
    errores = []
    if not m.is_watertight: errores.append("no es estanca")
    if not m.is_winding_consistent: errores.append("orientación incoherente")
    if m.volume <= 0: errores.append("volumen no positivo (normales invertidas)")
    n = len(m.split(only_watertight=False))
    if n != piezas_esperadas(ruta): errores.append(f"{n} piezas (se esperaban {piezas_esperadas(ruta)})")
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


def validar_3mf_dos_colores(ruta, w):
    """3MF a dos colores: dos mallas (base + letras y dibujos) agrupadas en un objeto de componentes,
    cada una con su material; ambas estancas y sin solaparse (la suma de volúmenes = volumen de la unión)."""
    modelo = w.CreateModel()
    lector = modelo.QueryReader("3mf")
    lector.SetStrictModeActive(True)
    lector.ReadFromFile(ruta)
    errores = []
    if lector.GetWarningCount(): errores.append(f"{lector.GetWarningCount()} avisos de lib3mf")
    if modelo.GetUnit() != lib3mf.ModelUnit.MilliMeter: errores.append("unidad distinta de mm")
    it = modelo.GetMeshObjects()
    mallas = []
    while it.MoveNext():
        o = it.GetCurrentMeshObject()
        if not o.IsManifoldAndOriented(): errores.append(f"{o.GetName()}: no manifold/orientada")
        vs = o.GetVertices()
        tri = o.GetTriangleIndices()
        mallas.append(trimesh.Trimesh([v.Coordinates[:] for v in vs], [t.Indices[:] for t in tri], process=True))
    if len(mallas) != 2: errores.append(f"{len(mallas)} mallas (se esperaban 2)")
    comp = modelo.GetComponentsObjects()
    nc = 0
    while comp.MoveNext(): nc += 1
    if nc != 1: errores.append(f"{nc} objetos agrupados (se esperaba 1)")
    datos = {}
    if len(mallas) == 2:
        for m in mallas:
            if not m.is_watertight: errores.append("una parte no es estanca")
        union = trimesh.boolean.union(mallas, engine="manifold")
        suma = sum(m.volume for m in mallas)
        if abs(suma - union.volume) > 1e-3 * union.volume: errores.append(f"las partes se solapan ({suma:.1f} ≠ {union.volume:.1f})")
        datos = {"volumen": round(float(union.volume), 1), "base": round(float(mallas[0].volume), 1),
                 "detalle": round(float(mallas[1].volume), 1), "medidas": [round(float(x), 2) for x in union.extents]}
    return errores, datos


def laminar(ruta, partes=1):
    salida = ruta + ".gcode"
    p = subprocess.run(["xvfb-run", "-a", "prusa-slicer", "--export-gcode", "--info", ruta, "--output", salida],
                       capture_output=True, text=True, timeout=300)
    texto = p.stdout + p.stderr
    errores = []
    # Por línea de órdenes, PrusaSlicer toma cada color de un 3MF como un objeto suelto. Los detalles de una figura
    # no tocan la cama y no se pueden laminar solos: la pieza entera la lamina laminar_dos_extrusores.
    suelto = partes == 2 and "no extrusions in the first layer" in texto
    if not suelto and (p.returncode != 0 or not os.path.exists(salida)): errores.append(f"PrusaSlicer falló ({p.returncode})")
    if suelto:
        texto = subprocess.run(["xvfb-run", "-a", "prusa-slicer", "--info", ruta], capture_output=True, text=True, timeout=300).stdout
    if texto.count("manifold = yes") < partes: errores.append("PrusaSlicer: no manifold")
    n = piezas_esperadas(ruta)
    if partes == 1 and not re.search(rf"number_of_parts =\s+{n}\b", texto): errores.append(f"PrusaSlicer: nº de partes ≠ {n}")
    if os.path.exists(salida): os.remove(salida)
    return errores


def laminar_dos_extrusores(ruta):
    """Comprueba que la geometría a dos colores se lamina con 2 extrusores y produce cambios de herramienta.
    PrusaSlicer por línea de órdenes no ofrece el diálogo «¿objeto de varias partes?» de la interfaz, así que
    aquí se reempaqueta como proyecto de PrusaSlicer (una malla + Slic3r_PE_model.config con un volumen por
    color). Solo es una prueba: la app no exporta este formato."""
    import zipfile, tempfile
    z = zipfile.ZipFile(ruta)
    xml = z.read("3D/3dmodel.model").decode()
    V, T, vols = [], [], []
    for cuerpo in re.findall(r"<object [^>]*>(.*?)</object>", xml, re.S):
        if "<mesh>" not in cuerpo: continue
        vs = re.findall(r'<vertex x="([^"]+)" y="([^"]+)" z="([^"]+)"', cuerpo)
        ts = re.findall(r'<triangle v1="(\d+)" v2="(\d+)" v3="(\d+)"', cuerpo)
        d, a = len(V), len(T)
        V += vs
        T += [(int(x) + d, int(y) + d, int(w) + d) for x, y, w in ts]
        vols.append((a, len(T) - 1))
    modelo = ('<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="en-US" '
              'xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:slic3rpe="http://schemas.slic3r.org/3mf/2017/06">'
              '<metadata name="slic3rpe:Version3mf">1</metadata><resources><object id="1" type="model"><mesh><vertices>'
              + "".join(f'<vertex x="{a}" y="{b}" z="{c}"/>' for a, b, c in V) + "</vertices><triangles>"
              + "".join(f'<triangle v1="{a}" v2="{b}" v3="{c}"/>' for a, b, c in T)
              + '</triangles></mesh></object></resources><build><item objectid="1" transform="1 0 0 0 1 0 0 0 1 100 100 0"/></build></model>')
    config = ('<?xml version="1.0" encoding="UTF-8"?>\n<config><object id="1" instances_count="1">'
              + "".join(f'<volume firstid="{a}" lastid="{b}"><metadata type="volume" key="extruder" value="{i + 1}"/></volume>'
                        for i, (a, b) in enumerate(vols)) + "</object></config>")
    errores = []
    with tempfile.TemporaryDirectory() as tmp:
        proyecto, gcode = os.path.join(tmp, "p.3mf"), os.path.join(tmp, "p.gcode")
        with zipfile.ZipFile(proyecto, "w", zipfile.ZIP_DEFLATED) as o:
            for n in ("[Content_Types].xml", "_rels/.rels"): o.writestr(n, z.read(n))
            o.writestr("3D/3dmodel.model", modelo)
            o.writestr("Metadata/Slic3r_PE_model.config", config)
        p = subprocess.run(["xvfb-run", "-a", "prusa-slicer", "--export-gcode", "--nozzle-diameter", "0.4,0.4",
                            "--temperature", "210,210", "--wipe-tower", "--use-relative-e-distances", proyecto,
                            "--output", gcode], capture_output=True, text=True, timeout=300)
        if p.returncode != 0 or not os.path.exists(gcode):
            return [f"PrusaSlicer 2 extrusores falló ({p.returncode})"]
        z_actual, cambios = None, []
        for linea in open(gcode):
            if linea.startswith(";Z:"): z_actual = float(linea[3:])
            elif linea.strip() == "T1" and z_actual is not None: cambios.append(z_actual)
        if not cambios: errores.append("PrusaSlicer 2 extrusores: el segundo color no se imprime")
    return errores


def main():
    carpeta = sys.argv[1]
    con_laminador = "--laminar" in sys.argv
    w = lib3mf.get_wrapper()
    fallos = 0
    informe = {}
    for stl in sorted(glob.glob(os.path.join(carpeta, "*.stl"))):
        nombre = os.path.basename(stl)[:-4]
        errores, datos = validar_malla(stl)
        errores_obj, datos_obj = validar_malla(stl[:-4] + ".obj")
        errores += [f"OBJ: {e}" for e in errores_obj]
        if abs(datos_obj["volumen"] - datos["volumen"]) > 0.11 or any(abs(a - b) > 0.011 for a, b in zip(datos_obj["medidas"], datos["medidas"])):
            errores.append(f"OBJ distinto del STL: {datos_obj}")
        errores += validar_3mf(stl[:-4] + ".3mf", w)
        if con_laminador:
            errores += laminar(stl) + laminar(stl[:-4] + ".3mf") + laminar(stl[:-4] + ".obj")
        informe[nombre] = {"ok": not errores, "errores": errores, **datos}
        print(("OK   " if not errores else "FALLO") + f" {nombre} {datos} {'; '.join(errores)}")
        fallos += bool(errores)
    for tmf in sorted(glob.glob(os.path.join(carpeta, "*-2c.3mf"))):
        nombre = os.path.basename(tmf)[:-4]
        errores, datos = validar_3mf_dos_colores(tmf, w)
        if con_laminador:
            errores += laminar(tmf, partes=2) + laminar_dos_extrusores(tmf)
        informe[nombre] = {"ok": not errores, "errores": errores, **datos}
        print(("OK   " if not errores else "FALLO") + f" {nombre} {datos} {'; '.join(errores)}")
        fallos += bool(errores)
    with open(os.path.join(carpeta, "validacion-externa.json"), "w") as f:
        json.dump(informe, f, indent=1, ensure_ascii=False)
    print(f"\n{len(informe) - fallos}/{len(informe)} modelos válidos" + (" (incluye laminado en PrusaSlicer)" if con_laminador else ""))
    sys.exit(1 if fallos or not informe else 0)


if __name__ == "__main__":
    main()
