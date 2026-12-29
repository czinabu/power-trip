// POWER TRIP (testing only): deterministic target-reservation policy.
import assert from 'node:assert/strict';
import {livePadawanOpponent,isPadawanFighter,playerOpponent,chooseOtherOpponent,ordinaryPadawanDuel} from '../../src/allies/padawan-target.js';
const foe=(name,x,z,extra={})=>({name,type:'grunt',hp:44,group:{position:{x,z}},t:{},state:'chase',...extra});
const a=foe('player',0,2),b=foe('other',2,2),c=foe('third',4,1),bad=foe('fallen',1,2,{dead:true});
const start={foes:[a,b,c,bad],pos:{x:0,z:0},yaw:0,focusAge:10};
let n=0;
function eq(x,y,msg){assert.equal(x,y,msg);n++}
eq(playerOpponent({...start,focus:a,focusAge:1}),a,'recent combat');
eq(playerOpponent({...start,lock:b,focus:a,focusAge:1}),b,'player retarget overrides old hit');
eq(playerOpponent({...start,swing:c,focus:a,focusAge:1}),c,'current cut overrides old hit');
eq(playerOpponent({...start,lock:bad,focus:a,focusAge:1}),a,'dead lock invalid');
eq(playerOpponent({...start,duel:c}),c,'named duel reserved');
eq(playerOpponent({...start,aim:b}),b,'nearby crosshair target');
eq(playerOpponent({...start,aim:foe('stale',0,2)}),a,'stale aim invalid');
eq(playerOpponent({...start,aim:foe('behind',0,-2),foes:[a,foe('foreign',0,-2)]}),a,'unexpected aim ignored');
eq(playerOpponent({...start,lock:foe('foreign',1,0)}),a,'foreign lock ignored');
eq(playerOpponent({...start,focus:b,focusAge:-1}),a,'stale clock ignored');
eq(playerOpponent({...start,foes:[bad]}),null,'no live foe');
const score=e=>e===b?2:e===c?3:0, ok=e=>livePadawanOpponent(e);
const choose=(opts={})=>chooseOtherOpponent({foes:[a,b,c,bad],primary:a,current:null,eligible:ok,score,claimed:()=>false,...opts});
eq(choose(),b,'2v2 select other');
eq(choose({foes:[a,b]}),b,'two foes split');
eq(choose({foes:[a]}),null,'2v1 fallback to normal selector');
eq(choose({eligible:e=>e===a}),null,'unreachable alternatives fallback');
eq(choose({claimed:e=>e===b}),c,'third unclaimed foe preferred');
eq(choose({current:c}),c,'keep valid current engagement');
eq(choose({primary:b}),a,'player moved reservation');
eq(choose({primary:null}),null,'no reservation');
const regular=foe('regular',3,3,{type:'acolyte'});
eq(ordinaryPadawanDuel(regular,null,null),true,'ordinary duellist allowed');
for(const protectedFlag of ['champion','warbringer','fin','wanted','aiHold','sparring','hpFloor','rails','dmgRule','dummy']){
  eq(ordinaryPadawanDuel({...regular,[protectedFlag]:true},null,null),false,protectedFlag+' stays protected');
}
eq(ordinaryPadawanDuel({...regular,ward:0},null,null),false,'ward protected');
eq(ordinaryPadawanDuel(regular,regular,null),false,'boss protected');
eq(ordinaryPadawanDuel(regular,null,regular),false,'finale protected');
eq(ordinaryPadawanDuel({...regular,state:'lock'},null,null),false,'bind protected');
eq(ordinaryPadawanDuel({...regular,state:'grasped'},null,null),false,'grasp protected');
eq(ordinaryPadawanDuel({...regular,state:'yield'},null,null),false,'yield protected');
const tavi={apprentice:true,def:{hero:'jedi'},role:{melee:true}};
eq(isPadawanFighter(tavi,'jedi'),true,'actual Padawan only');
eq(isPadawanFighter({...tavi,apprentice:false},'jedi'),false,'normal Jedi unchanged');
eq(isPadawanFighter(tavi,'trooper'),false,'other hero unchanged');
console.log('Padawan target policy:',n,'assertions passed');
