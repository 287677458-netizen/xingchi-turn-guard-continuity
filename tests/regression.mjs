import fs from 'node:fs';
import vm from 'node:vm';
import {fixture,count,msg} from './fixtures.mjs';
const root = new URL('../.test-results/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1');
fs.mkdirSync(root,{recursive:true});
const box={console:{log(){}}};vm.createContext(box);
vm.runInContext(fs.readFileSync(new URL('../turn-guard.middleware.js',import.meta.url),'utf8').replace('export function onProvider','function onProvider')+'\nglobalThis.hook=onProvider;',box);
const ctx={provider:{id:'xingchiapi',origin:'https://api.xingchiapi.com'},protocol:'responses',path:'/v1/responses'};
const compact=b=>box.hook(b,ctx)||b;
const results=[];
function test(name,pass,detail){results.push({name,pass,detail});if(!pass)console.error('FAIL',name,detail);}
for(const n of [84,85,86,100,140,141,195,196,1000]){
 const b=fixture(n),before=JSON.stringify(b),o=compact(b);
 test('round_boundary_'+n,count(o.input)===(n<=85?n:n-Math.ceil((n-85)/55)*55),count(o.input));
 test('input_unchanged_'+n,JSON.stringify(b)===before);
 const ids=new Set(o.input.filter(x=>x.type==='function_call').map(x=>x.call_id));
 test('tool_pairs_'+n,o.input.filter(x=>x.type==='function_call_output').every(x=>ids.has(x.call_id)));
 // Every folded non-reasoning fact must be present in decoded archival records
 // or as an intact role-preserving instruction message.
 if(n>85){const d=o.input.find(x=>x.role==='user'&&x.content?.[0]?.text?.startsWith('<turn-guard-checkpoint'))?.content[0].text;
 const records=JSON.parse(d.slice(d.indexOf('[{'),d.lastIndexOf('\n</')));
 for(const original of b.input){if(original.type==='reasoning')continue;
  const encoded=JSON.stringify(original);
  test('record_retained_'+n+'_'+(original.call_id||original.role),[...o.input,...records].some(x=>JSON.stringify(x)===encoded));
 }
 }
}
for(const [scenario,fact] of [['basic','parallelism=3'],['long-user','retention_days=47'],['old-output','MAP-Q7V4'],['digest-overflow','violet-928']]){
 const b=fixture(86,scenario);const o=compact(b);const text=JSON.stringify(o);
 test('previous_failure_'+scenario,text.includes(fact));
 test('file_retained_'+scenario,text.includes('src/settlement.csv.ts'));
 fs.writeFileSync(root+scenario+'-fixed.json',JSON.stringify(o,null,2));
}
const b=fixture(86);b.input.splice(12,0,msg('developer','DEV-ALPHA-617'));
const o=compact(b);test('mid_history_developer_role',o.input.some(x=>x.role==='developer'&&JSON.stringify(x).includes('DEV-ALPHA-617')));
const huge=fixture(86,'old-output');huge.input[10]={type:'function_call_output',call_id:'call_fixture_4',output:'A'.repeat(24000)+'TAIL-FACT-915'};
test('large_tool_output_preserved',JSON.stringify(compact(huge)).includes('TAIL-FACT-915'));
const f=fixture(86),g=fixture(87);const digest=x=>compact(x).input.find(x=>x.content?.[0]?.text?.startsWith('<turn-guard-checkpoint'));
test('same_epoch_prefix_stable',JSON.stringify(digest(f))===JSON.stringify(digest(g)));
test('goal_creation_retained',JSON.stringify(compact(f)).includes('acceptance target is 17'));
test('goal_status_retained',JSON.stringify(compact(f)).includes('active'));
fs.writeFileSync(root+'offline-regression.json',JSON.stringify({total:results.length,failed:results.filter(x=>!x.pass),checks:results},null,2));
console.log(JSON.stringify({total:results.length,failed:results.filter(x=>!x.pass)},null,2));
if(results.some(x=>!x.pass))process.exitCode=1;
