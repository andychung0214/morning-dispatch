import { lapLength } from './run';

// 整圈安排兩個長彎與三個短彎，讓連續配送的路線和方向在起點銜接。
const a=4*Math.PI/lapLength;
const b=6*Math.PI/lapLength;
export const bend = (s:number) => 5.2*Math.sin(s*a) - 2.4*Math.sin(s*b);
export const yaw = (s:number) => -Math.atan(5.2*a*Math.cos(s*a) - 2.4*b*Math.cos(s*b));
