// Which holes belong to which course. Hole numbers inside the game: 0–17 ADVENTURE (courses.js), 18–35 CITY (city-courses.js).
// FULL ROUND plays both in one go; it is a course of its own in the records, never the sum of two others.
import { buildCourse, HOLES, holeLimit } from './courses.js';
import { buildCity, CITY_HOLES, cityLimit } from './city-courses.js';
const seq = (a, n) => Array.from({ length: n }, (_, i) => a + i);
export const ALL_HOLES = [...HOLES, ...CITY_HOLES];
export const buildHole = (i, o) => i < 18 ? buildCourse(i, o) : buildCity(i - 18, o);
export const limitOf = i => i < 18 ? holeLimit(i) : cityLimit(i - 18);
export const parOf = i => ALL_HOLES[i].par;
const round = (id, name, sub, holes, img) => ({ id, name, sub, holes, img, par: holes.reduce((a, i) => a + parOf(i), 0) });
export const ROUNDS = {
  adventure: round('adventure', 'ADVENTURE GOLF', '숲에서 우주까지, 6개 월드', seq(0, 18), './course/adventure.webp'),
  city: round('city', 'CITY GOLF', '우리 동네가 골프장이 된다', seq(18, 18), './course/city.webp'),
  full: round('full', 'FULL ROUND', '어드벤처 18홀 + 시티 18홀 연속', seq(0, 36), './course/full.webp'),
};
