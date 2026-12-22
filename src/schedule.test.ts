import {test,expect} from 'vitest';import {schedule,Task} from './schedule';
const t=(id:string,x:Partial<Task>={}):Task=>({id,title:id,description:'',minutes:60,priority:2,difficulty:'easy',start:null,fixed:false,subtasks:[],done:false,theme:0,...x});
test('respects fixed times and breaks',()=>{const r=schedule([t('a',{fixed:true,start:'17:00'}),t('b'),t('c')],16*60);expect(r.map(x=>x.start)).toEqual(['17:00','18:10','19:20'])});
test('does not cram',()=>{expect(schedule([t('a',{minutes:90})],22*60)[0].start).toBeNull()});
