// A chunky jeepney, facing +x.
import { box, cyl, ball, group, textPanel } from './kit.js';

export function makeJeepney(parent, color = 0xd8503c, route = 'BAYAN') {
  const g = group(parent);
  box(g, 2.5, .55, 1.25, 0xc9d0d4, -.25, .65, 0, .12);
  box(g, 2.5, .14, 1.29, color, -.25, .72, 0, .04);
  box(g, 2.5, .08, 1.29, 0xf2c14e, -.25, .52, 0, .03);
  box(g, 2.3, .5, 1.16, 0x2f4652, -.35, 1.14, 0, .05);
  for (const x of [-1.45, -.9, -.35, .2, .75]) for (const z of [-.59, .59]) box(g, .09, .52, .06, 0xfff1d6, x, 1.14, z, .02);
  box(g, 2.75, .18, 1.38, 0xfff1d6, -.28, 1.48, 0, .08);
  box(g, 2.3, .07, 1.05, color, -.35, 1.62, 0, .03);
  box(g, .85, .5, .95, color, 1.35, .7, 0, .18);
  box(g, .06, .34, .6, 0xc9d0d4, 1.79, .7, 0, .02);
  for (const z of [-.34, .34]) ball(g, .1, 0xfff3b0, 1.78, .78, z);
  box(g, .14, .12, 1.35, 0xd9dee1, 1.8, .45, 0, .04);
  for (const x of [-1.05, 1.2]) for (const z of [-.64, .64]) {
    cyl(g, .3, .3, .2, 0x2e2a28, x, .32, z).rotation.x = Math.PI / 2;
    cyl(g, .13, .13, .22, 0xd9d2c3, x, .32, z).rotation.x = Math.PI / 2;
  }
  textPanel(g, route, 1.3, .24, '#fff1cf', '#8a3f24', -.35, .7, .66);
  return g;
}
