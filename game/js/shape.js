// Sizes and curves shared by every map. 1 unit = 1 metre. The camera looks towards -x,-z.
export const WALK = .12, HALF = 6; // kerb height, half road width
// Signed distance to a rounded rectangle: negative inside.
export const boxDist = (x, z, cx, cz, w, d, r) => { const a = Math.abs(x - cx) - w / 2 + r, b = Math.abs(z - cz) - d / 2 + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; };
// A curved hole: s metres in from the rim, bank metres of curve, D metres deep.
export const dish = (s, bank, D) => s <= 0 ? 0 : -D * (1 - Math.pow(1 - Math.min(1, s / bank), 1.8));

// Is a point inside a closed wavy outline f(angle), m metres wider?
export const inside = (L, f, x, z, m = 0) => { const dx = x - L.x, dz = z - L.z; return Math.hypot(dx, dz) < f(Math.atan2(dz, dx)) + m; };
