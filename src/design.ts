import {z} from 'zod';
import {iconNames,type IconName} from 'lucide-react/dynamic';
const hex=z.string().regex(/^#[0-9a-fA-F]{6}$/);
export const Design=z.object({name:z.string().max(40),icon:z.string(),bg:hex,bg2:hex,accent:hex,radius:z.number().min(0).max(40),svg:z.string().startsWith('<svg').max(12000)});
export type Design=z.infer<typeof Design>;
export const toIcon=(n:string):IconName=>(iconNames as string[]).includes(n)?n as IconName:'sparkles';
/** shown as <img>, so scripts inside AI-made SVG never run */
export const artUrl=(svg:string)=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.includes('xmlns=')?svg:svg.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"'));
const STYLES=['isometric scene','layered paper cut','neon line art','constellation map','retro poster','bauhaus geometry','topographic landscape','pixel art','comic burst','blueprint drawing'];
export const randomStyle=()=>STYLES[Math.floor(Math.random()*STYLES.length)];
