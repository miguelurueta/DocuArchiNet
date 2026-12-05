'use strict';
// Overlay temporal sobre el enlace V2; no modifica fuentes ni el escritor.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ROOT=path.resolve(__dirname,'../../../..'),BINDING='Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorDocumentoImportacion.ProtocoloV2.vb',CORE='tests/Fixtures/ProduccionDocumental/Doc118PerdidaAcuseV2.vb',TEMPLATE='tools/e2e/fixtures/Doc132ReceptionAckBinding.vb';
const LEGACY='Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorDocumentoImportacion.Legacy.vb',CONFIRMATION='tools/e2e/fixtures/Doc132ReceptionConfirmationBinding.vb';
const CONTINUATION=Object.freeze({producerWindowId:'dcf1f5de1a76b9915122b327b95ff490',planId:'126',loteId:'71',raizId:'94',archivoA:'5157',archivoB:'5158'});
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const check=(v,c)=>{if(!v)throw Error('DOC132_RECEPTION_'+c);};
function validateScope(s){
 const fields=['issueKey','scenario','windowId','rootName','fileNames','contentSha256','bytes','expiresUtc'];
 if(s?.existing!==undefined)fields.push('existing');
 if(s?.continuation!==undefined)fields.push('continuation');
 check(s&&Object.keys(s).length===fields.length&&fields.every(f=>Object.hasOwn(s,f))&&s.issueKey==='DOC-132'&&s.scenario==='RECEPTION-INDEPENDENT'&&/^[a-f0-9]{32}$/.test(s.windowId||''),'SCOPE_INVALID');
 if(s.existing!==undefined)check(s.existing&&Object.keys(s.existing).sort().join()==='planId,producerWindowId'&&s.existing.planId==='125'&&s.existing.producerWindowId==='74c088c25f897d7cf131713b05c07c20'&&s.windowId!==s.existing.producerWindowId,'EXISTING_PLAN_SCOPE_CHANGED');
 if(s.continuation!==undefined)check(!s.existing&&s.continuation&&Object.keys(s.continuation).length===Object.keys(CONTINUATION).length&&Object.entries(CONTINUATION).every(([k,v])=>s.continuation[k]===v)&&s.windowId!==CONTINUATION.producerWindowId&&s.bytes==='677'&&s.contentSha256==='a5f1924afbae4bd631de893c49a56d9f09219075113e6da2ec983602cff84c6c','CONTINUATION_SCOPE_CHANGED');
 check(s.rootName==='DOC132R'+(s.continuation?.producerWindowId||s.existing?.producerWindowId||s.windowId).slice(0,12)&&JSON.stringify(s.fileNames)===JSON.stringify(['225-DOC132-7000000001-MODELOPRUEBA.pdf','225-DOC132-7000000002-MODELOPRUEBA.pdf'])&&/^[a-f0-9]{64}$/.test(s.contentSha256||'')&&/^[1-9][0-9]{0,7}$/.test(s.bytes||'')&&typeof s.expiresUtc==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{7}Z$/.test(s.expiresUtc)&&Number.isFinite(Date.parse(s.expiresUtc)),'FIXTURE_INVALID');return s;
}
const once=(source,from,to)=>{check(source.split(from).length===2,'BINDING_CHANGED');return source.replace(from,()=>to);};
function overlay(source,confirmation=false){
 const call='Return _adaptador.AlmacenarV2(contexto, raiz, archivo, snapshot, intento, lote.Revision, _persistencia)';
 if(confirmation)return once(source,call,`Using doc132Fault = Doc132ReceptionConfirmationBinding.Abrir(comando, lote.Revision)
                ${call}
            End Using`);
 return once(source,call,`Using doc132Fault = Doc132ReceptionAckBinding.Abrir(comando, lote.Revision)
                If doc132Fault Is Nothing Then ${call}
                Return _adaptador.AlmacenarV2(contexto, raiz, archivo, snapshot, intento, lote.Revision, doc132Fault.Decorar(_persistencia))
            End Using`);
}
function overlayVerifier(source){return once(source,'catalogos.ComprobarAlmacenamiento(comando, datos, resultado)','Doc132ReceptionConfirmationBinding.Verificar(comando, Function() catalogos.ComprobarAlmacenamiento(comando, datos, resultado))');}
function render(s,directory){
 validateScope(s);let text=fs.readFileSync(path.join(ROOT,s.continuation?CONFIRMATION:TEMPLATE),'utf8');
 const values={RUN:s.windowId,ROOT:s.rootName,NAME:s.fileNames[0],CONTENT:s.contentSha256,BYTES:s.bytes,DIRECTORY:directory,EXPIRY:s.expiresUtc};
 for(const [k,v]of Object.entries(values))text=once(text,'__'+k+'__',v.replaceAll('"','""'));return text;
}
function generate(directory,s){
 validateScope(s);const dir=path.resolve(directory),rel=path.relative(path.join(ROOT,'.tmp'),dir);check(rel&&!rel.startsWith('..')&&!path.isAbsolute(rel)&&!fs.existsSync(dir),'FRESH_DIRECTORY_REQUIRED');
 let parent=path.dirname(dir);while(parent!==ROOT){check(!fs.existsSync(parent)||!fs.lstatSync(parent).isSymbolicLink(),'PATH_INVALID');parent=path.dirname(parent);}
 const original=fs.readFileSync(path.join(ROOT,BINDING),'utf8'),changed=overlay(original,!!s.continuation),markerDirectory=path.join(ROOT,'App_Data','DOC132-RECEPTION-'+s.windowId);
 const binding=path.join(dir,'AdaptadorDocumentoImportacion.ProtocoloV2.Laboratory.vb'),helper=path.join(dir,'Doc132ReceptionAckBinding.vb'),targetsPath=path.join(dir,'laboratory-only.targets');fs.mkdirSync(dir,{recursive:true});
 fs.writeFileSync(binding,changed,{flag:'wx'});fs.writeFileSync(helper,render(s,markerDirectory),{flag:'wx'});
 let legacyItem='';if(s.continuation){const legacy=path.join(dir,'AdaptadorDocumentoImportacion.Legacy.Laboratory.vb');fs.writeFileSync(legacy,overlayVerifier(fs.readFileSync(path.join(ROOT,LEGACY),'utf8')),{flag:'wx'});legacyItem=legacy;}
 const xml=v=>v.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
 fs.writeFileSync(targetsPath,`<Project xmlns="http://schemas.microsoft.com/developer/msbuild/2003"><Target Name="Doc132ReceptionLaboratoryOverlay" BeforeTargets="CoreCompile"><ItemGroup><Compile Remove="${BINDING.replaceAll('/','\\')}" /><Compile Include="${xml(binding)}" /><Compile Include="${xml(helper)}" />${legacyItem?`<Compile Remove="${LEGACY.replaceAll('/','\\')}" /><Compile Include="${xml(legacyItem)}" />`:`<Compile Include="${xml(path.join(ROOT,CORE))}" />`}</ItemGroup></Target></Project>`,{flag:'wx'});
 return{dir,targetsPath,markerDirectory,scopeSha256:sha(JSON.stringify(s)),sourceBindingSha256:sha(original),bindingSha256:sha(changed),helperSha256:sha(fs.readFileSync(helper)),coreSha256:sha(fs.readFileSync(path.join(ROOT,CORE)))};
}
module.exports={ROOT,BINDING,CORE,TEMPLATE,LEGACY,CONFIRMATION,CONTINUATION,sha,validateScope,overlay,overlayVerifier,render,generate};
