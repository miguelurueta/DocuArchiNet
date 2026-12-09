'use strict';
const fs=require('node:fs'),path=require('node:path');
const {sha}=require('./laboratory-runtime-lease.cjs');
const PROJECT='GestionDocumental-Docuarchi.net.vbproj';
function sourceFiles(root){
 const xml=fs.readFileSync(path.join(root,PROJECT),'utf8');
 const files=[PROJECT,...[...xml.matchAll(/<(?:Compile|EmbeddedResource) Include="([^"]+)"/g)].map(x=>x[1].replaceAll('\\','/'))];
 return [...new Set(files)].sort().map(file=>{
  if(file.includes('$(')||path.isAbsolute(file)||file.split(/[\\/]/).some(p=>p==='..'||p==='.')||path.relative(root,path.resolve(root,file)).startsWith('..')||!fs.statSync(path.join(root,file)).isFile())throw Error('DOC133_SOURCE_INPUT_INVALID');
  return file;
 });
}
function collectSourceInputs(root){return Object.fromEntries(sourceFiles(root).map(file=>[file,sha(fs.readFileSync(path.join(root,file)))]));}
module.exports={sourceFiles,collectSourceInputs};
