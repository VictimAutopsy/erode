/* ---------- 4da. The clock of a trip ----------
   He comes up in the afternoon. The sun sinks for three quarters of an hour, the night is twenty minutes, and then it rises where the Rows are looking.
   Everything about the light follows from one number, the time he has been out (G.t), so a saved trip needs nothing more. To make the day longer or
   shorter, change DAY. Angles are in degrees, counted from north by way of east. ---------- */
const DAY = { left: 45 * 60, night: 20 * 60, day: 90 * 60, from: .72 }; // seconds of daylight left when he comes up, the night, the whole day after it; and how far round the sun already is
const CLK = { u: .72, e: 24, az: 219, n: 0, sun: 1, moon: 0, key: 'sun', le: 34 }; // how far round, how high the sun is, where, how dark it is, how strong the sun and the moon are, which of them throws the shadows
const dayAt = t => { if (t < DAY.left) return lerp(DAY.from, 1, t / DAY.left); t = (t - DAY.left) % (DAY.night + DAY.day); return t < DAY.night ? 1 + t / DAY.night : (t - DAY.night) / DAY.day; }; // 0 sunrise, 1 sunset, 2 sunrise again
const sunHigh = u => u < 1 ? 31 * Math.sin(Math.PI * u) : -15 * Math.sin(Math.PI * (u - 1));
const upFrom = (v, az, e) => { const a = az * Math.PI / 180, h = e * Math.PI / 180; return v.set(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)); };
/* Seconds until the next nightfall, or until the sun is back. */
const lightLeft = t => { if (t < DAY.left) return DAY.left - t; t = (t - DAY.left) % (DAY.night + DAY.day); return t < DAY.night ? DAY.night - t : DAY.night + DAY.day - t; }, isNight = t => dayAt(t) >= 1;
function setClock(t) { // the sun, the moon, and the light that comes from whichever of them is stronger
  const u = CLK.u = dayAt(t), e = CLK.e = sunHigh(u), d = Math.PI / 180; CLK.az = u < 1 ? 25 + 270 * u : 295 + 90 * (u - 1); upFrom(SUN, CLK.az, e);
  const ma = u < 1 ? 222 + 288 * u : 150 + 72 * (u - 1), me = 26 + 17 * Math.cos((ma - 180) * d); upFrom(MOON, ma, me); ARR.az1 = Math.atan2(MOON.x, MOON.z); ARR.el1 = Math.asin(MOON.y);
  CLK.n = ss(-1.5, -9, e); CLK.sun = ss(-1.6, 3.6, e); CLK.moon = ss(-3.2, -9, e); CLK.key = e > -2.4 ? 'sun' : 'moon'; /* neither shines when they change places */
  if (CLK.key === 'sun') upFrom(LIGHT, CLK.az, CLK.le = 24 + .42 * Math.max(0, e)); else upFrom(LIGHT, ma, CLK.le = Math.max(27, me)); /* higher than it stands, so that the land is lit, but lower as the day goes: the shadows grow */
}
