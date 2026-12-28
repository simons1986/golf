// Joins the still parts of a model that share a material, group by group, so a character costs a few draw calls instead of dozens.
// keep = meshes that move or change on their own and must stay separate.
import * as G from '../vendor/three-lite.js';
export function bake(root, keep = []) {
  const K = new Set(keep), groups = []; root.traverse(o => { if (!o.isMesh) groups.push(o); });
  for (const g of groups) {
    const by = new Map(); for (const m of g.children) if (m.isMesh && !m.isInstancedMesh && !K.has(m) && m.visible && !m.children.length && m.geometry.attributes.uv) { const k = m.material.uuid + (m.castShadow ? 's' : '') + m.renderOrder; if (!by.has(k)) by.set(k, []); by.get(k).push(m); }
    for (const list of by.values()) {
      if (list.length < 2) continue; let nv = 0, ni = 0; for (const m of list) { nv += m.geometry.attributes.position.count; ni += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count; }
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), v = new G.Vector3(); let a = 0, b = 0;
      for (const m of list) {
        m.updateMatrix(); const at = m.geometry.attributes, c = at.position.count, s = m.scale;
        for (let i = 0; i < c; i++) { v.fromBufferAttribute(at.position, i).applyMatrix4(m.matrix); pos.set([v.x, v.y, v.z], (a + i) * 3); v.fromBufferAttribute(at.normal, i); v.set(v.x / s.x, v.y / s.y, v.z / s.z).applyQuaternion(m.quaternion).normalize(); nor.set([v.x, v.y, v.z], (a + i) * 3); uv[(a + i) * 2] = at.uv.getX(i); uv[(a + i) * 2 + 1] = at.uv.getY(i); }
        const ix = m.geometry.index; if (ix) for (let i = 0; i < ix.count; i++) idx[b++] = a + ix.getX(i); else for (let i = 0; i < c; i++) idx[b++] = a + i; a += c; m.geometry.dispose(); g.remove(m);
      }
      const geo = new G.BufferGeometry(); geo.setAttribute('position', new G.BufferAttribute(pos, 3)); geo.setAttribute('normal', new G.BufferAttribute(nor, 3)); geo.setAttribute('uv', new G.BufferAttribute(uv, 2)); geo.setIndex(new G.BufferAttribute(idx, 1));
      const j = new G.Mesh(geo, list[0].material); j.castShadow = list[0].castShadow; j.renderOrder = list[0].renderOrder; g.add(j);
    }
  }
  return root;
}
