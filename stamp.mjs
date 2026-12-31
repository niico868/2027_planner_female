// Run after changing anything: node stamp.mjs
// Lists every file for offline use and gives this version its own name, so installed copies pick up the update. Safe as a Cloudflare build command.
import{readdirSync,readFileSync,writeFileSync}from'fs';import{createHash}from'crypto';
const skip=new Set(['index.html','sw.js','stamp.mjs','README.md','package.json','wrangler.toml','wrangler.jsonc','node_modules','dist']),walk=d=>readdirSync(d,{withFileTypes:true}).filter(e=>!e.name.startsWith('.')&&!skip.has(e.name)).flatMap(e=>e.isDirectory()?walk(d+e.name+'/'):[(d+e.name).slice(2)]),files=walk('./').sort(),h=createHash('sha256');
for(const f of[...files,'index.html'])h.update(f).update(readFileSync(f));
const V='planner-'+h.digest('hex').slice(0,10),s=readFileSync('sw.js','utf8').replace(/const V='[^']*',FILES=\[[^\]]*\];/,`const V='${V}',FILES=${JSON.stringify(['./',...files])};`);writeFileSync('sw.js',s);console.log(V,files.length+' files');
