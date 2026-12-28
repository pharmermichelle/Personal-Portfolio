// Offline only. No connection strings, SQL execution or schema contents in output.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const [prod,baseline]=process.argv.slice(2);
if(!prod||!baseline||prod===baseline)throw Error('Supply separate export directories');
const read=(dir,name)=>readFileSync(join(dir,name),'utf8').replace(/\r\n/g,'\n').trim();
for(const name of ['schema.sql','extensions.txt','versions.txt']){
  const normalize=dir=>read(dir,name).replace(/^\\(?:un)?restrict [a-zA-Z0-9]+$/gm,'').trim();
  const a=normalize(prod),b=normalize(baseline);
  if(!a||!b||a!==b||
     (name==='versions.txt'&&a!==read(import.meta.dirname,'main.versions'))||
     (name==='schema.sql'&&!/CREATE TABLE public\.xp_ledger\b/.test(a))){
    console.error('REVIEW',name);
    process.exitCode=1;
  }else console.log('MATCH',name,createHash('sha256').update(a).digest('hex'));
}
