"""Verify historical owned originals and create an explicitly labeled mesh preview; no network or generation."""
from pathlib import Path
import json,struct,array,hashlib,shutil
ROOT=Path(__file__).resolve().parents[2]
target=ROOT/'infinite-canvas/web/public/workflow-examples'
target.mkdir(exist_ok=True)
proof=json.loads((ROOT/'docs/research/studio-implementation/live-media-131.json').read_text(encoding='utf-8'))
manifest=[]
for row in proof['operations']:
    if row['mode'] not in ['image','text-video','audio','model3d']: continue
    original=row['original']; source=ROOT/'.local/studio-live-media'/original['file']; data=source.read_bytes()
    assert len(data)==original['metadata']['bytes'] and hashlib.sha256(data).hexdigest()==original['metadata']['sha256']
    if row['mode']!='model3d':
        shutil.copyfile(source,target/source.name)
    else:
        n=struct.unpack_from('<I',data,12)[0]; gltf=json.loads(data[20:20+n]); binary=data[28+n:]
        def values(index,code):
            acc=gltf['accessors'][index]; view=gltf['bufferViews'][acc['bufferView']]; start=view.get('byteOffset',0)+acc.get('byteOffset',0)
            count=acc['count']*(3 if acc['type']=='VEC3' else 1); result=array.array(code); result.frombytes(binary[start:start+count*result.itemsize]); return result
        p=gltf['meshes'][0]['primitives'][0]; a=gltf['accessors'][p['attributes']['POSITION']]; positions=values(p['attributes']['POSITION'],'f'); faces=values(p['indices'],'I')
        lo=a['min']; hi=a['max']; scale=[127/max(hi[i]-lo[i],1e-8) for i in range(3)]; cells={}; remap=array.array('I'); points=array.array('f')
        for i in range(0,len(positions),3):
            key=tuple(round((positions[i+j]-lo[j])*scale[j]) for j in range(3))
            if key not in cells: cells[key]=len(points)//3; points.extend(positions[i:i+3])
            remap.append(cells[key])
        seen=set(); indices=array.array('I')
        for i in range(0,len(faces),3):
            tri=tuple(remap[faces[i+j]] for j in range(3))
            if len(set(tri))<3: continue
            key=tuple(sorted(tri))
            if key not in seen: seen.add(key); indices.extend(tri)
        raw=points.tobytes()+indices.tobytes()
        doc={'asset':{'version':'2.0','generator':'Historical Trellis2 workflow output; vertex-clustered display derivative, not original'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0}],'meshes':[{'primitives':[{'attributes':{'POSITION':0},'indices':1,'material':0}]}],'materials':[{'pbrMetallicRoughness':{'baseColorFactor':[0.86,0.84,0.78,1],'metallicFactor':0,'roughnessFactor':0.8},'doubleSided':True}],'buffers':[{'byteLength':len(raw)}],'bufferViews':[{'buffer':0,'byteOffset':0,'byteLength':len(points)*4,'target':34962},{'buffer':0,'byteOffset':len(points)*4,'byteLength':len(indices)*4,'target':34963}],'accessors':[{'bufferView':0,'componentType':5126,'count':len(points)//3,'type':'VEC3','min':lo,'max':hi},{'bufferView':1,'componentType':5125,'count':len(indices),'type':'SCALAR'}]}
        encoded=json.dumps(doc,separators=(',',':')).encode(); encoded+=b' '*((-len(encoded))%4); raw+=b'\0'*((-len(raw))%4)
        data=struct.pack('<III',0x46546c67,2,28+len(encoded)+len(raw))+struct.pack('<II',len(encoded),0x4e4f534a)+encoded+struct.pack('<II',len(raw),0x004e4942)+raw
        (target/'mesh-preview.glb').write_bytes(data)
        print(json.dumps({'source_vertices':len(positions)//3,'preview_vertices':len(points)//3,'preview_triangles':len(indices)//3,'preview_bytes':len(data)}))
    file='mesh-preview.glb' if row['mode']=='model3d' else source.name
    manifest.append({'mode':row['mode'],'model':row['model'],'file':file,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest(),'original_sha256':original['metadata']['sha256'],'original_bytes':original['metadata']['bytes'],'specification':original['metadata']['metadata'],'derived_preview':row['mode']=='model3d'})
(target/'provenance.json').write_text(json.dumps({'generated_on':'2026-10-29','source_evidence':'live-media-131.json','scope':'Authorized project-owned historical acceptance samples; no new GPU requests; mesh is explicitly a display derivative. Original media retained privately.','cases':manifest},indent=2)+'\n',encoding='utf-8')
