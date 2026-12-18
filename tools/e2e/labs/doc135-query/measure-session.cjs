const fs=require('fs');
const [base,output]=process.argv.slice(2);const url=new URL(base);
if(url.hostname!=='127.0.0.1'||url.protocol!=='http:')throw Error('LOOPBACK_REQUIRED');
const results=[];
async function call(method,body,cookie){
 const start=performance.now();const r=await fetch(base+'/Lab.asmx/'+method,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(40000)});
 if(!r.ok)throw Error('LAB_HTTP_'+r.status);
 const json=await r.json();if(!json.d)throw Error('LAB_ENVELOPE');
 return {method,clientMs:performance.now()-start,...json.d,cookie:r.headers.get('set-cookie')?.split(';')[0]};
}
async function pair(label,a,b,ca,cb){
 const t=performance.now();const values=await Promise.all([call(a,a==='Delay'?{milliseconds:800}:{},ca),call(b,b==='Delay'?{milliseconds:800}:{},cb)]);
 const clean=values.map(({cookie,...r})=>r);const overlap=Math.max(0,Math.min(...clean.map(r=>r.EndTicks))-Math.max(...clean.map(r=>r.StartTicks)))/10000;
 const item={label,wallMs:performance.now()-t,overlapMs:overlap,values:clean};results.push(item);console.log(JSON.stringify(item));
}
(async()=>{
 const a=await call('Init',{}),b=await call('Init',{});if(!a.cookie||!b.cookie||a.cookie===b.cookie)throw Error('TWO_FIXTURE_SESSIONS_REQUIRED');
 await call('Delay',{milliseconds:800},a.cookie);
 await pair('same-session-delay','Delay','Delay',a.cookie,a.cookie);
 await pair('different-session-delay','Delay','Delay',a.cookie,b.cookie);
 await pair('same-session-delay-repeat','Delay','Delay',a.cookie,a.cookie);
 await pair('different-session-delay-repeat','Delay','Delay',a.cookie,b.cookie);
 await call('Suggest',{},a.cookie);
 await pair('same-session-real-service','QueryAll','Suggest',a.cookie,a.cookie);
 await pair('different-session-real-service','QueryAll','Suggest',a.cookie,b.cookie);
 fs.writeFileSync(output,JSON.stringify({scope:'Isolated IIS Express ASMX fixture, synthetic Docker, no real login or production metadata; EnableSession=true in both routes',results},null,2));
})().catch(e=>{fs.writeFileSync(output,JSON.stringify({results,error:e.message},null,2));console.error('IIS_LAB_FAILED',e.message);process.exitCode=1;});
