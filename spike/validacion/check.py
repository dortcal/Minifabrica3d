import sys, glob, trimesh, lib3mf, os
w = lib3mf.get_wrapper()
for f in sorted(glob.glob(sys.argv[1] + '/*.stl')):
    m = trimesh.load(f, force='mesh')
    # trimesh fusiona vértices al cargar STL (como hacen los laminadores)
    bodies = m.split(only_watertight=False)
    print(os.path.basename(f), 'bytes', os.path.getsize(f), 'watertight', m.is_watertight, 'winding', m.is_winding_consistent,
          'vol', round(m.volume,1), 'cuerpos', len(bodies), 'euler', m.euler_number, 'ext', [round(x,2) for x in m.extents],
          'degenerados', int((m.area_faces < 1e-10).sum()))
    f3 = f[:-4] + '.3mf'
    model = w.CreateModel(); r = model.QueryReader('3mf'); r.SetStrictModeActive(True); r.ReadFromFile(f3)
    it = model.GetMeshObjects(); it.MoveNext(); mo = it.GetCurrentMeshObject()
    print('   3MF lib3mf(strict): unidad', model.GetUnit(), 'tri', mo.GetTriangleCount(), 'manifold', mo.IsManifoldAndOriented(), 'avisos', r.GetWarningCount())
