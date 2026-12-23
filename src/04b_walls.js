/* ---------- 4b. Building surfaces ---------- */
const wallMats = {}, wallUV = { m: .34, c: 1 / 5 }; // the materials come from 04f
/* Map a finished kit by position, so a wall reads as one surface however many boxes it is made of. */
function faceUV(g, s) { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); ay > ax && ay > az ? u.setXY(i, p.getX(i) * s, p.getZ(i) * s) : ax > az ? u.setXY(i, p.getZ(i) * s, p.getY(i) * s) : u.setXY(i, p.getX(i) * s, p.getY(i) * s); } return g; }
