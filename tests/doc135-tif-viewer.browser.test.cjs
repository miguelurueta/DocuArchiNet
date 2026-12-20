"use strict";
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const root=path.resolve(__dirname,'..');
const {JSDOM}=require(path.join(root,'tools/opsxj/node_modules/jsdom'));
const {chromium}=require(path.join(root,'tools/e2e/node_modules/@playwright/test'));
const packager=require('../tools/e2e/scripts/package-doc135-consulta-gabinete.cjs');
const viewers=['WebFormDaVisorVersionPublico.aspx','WebFormDaVisorDocuarchi.aspx','WebFormDaVisorVersion.aspx'];
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aXioAAAAASUVORK5CYII=','base64');

test('Chromium: los visores de Gabinetes resuelven el generador en la raiz virtual y decodifican su respuesta',async()=>{
 const requests=[];
 const server=http.createServer((request,response)=>{
  const url=new URL(request.url,'http://localhost');
  requests.push({path:url.pathname,query:url.search});
  if(['/ImageGenerator.axd','/Gestor/ImageGenerator.axd','/GestionDocumental-Docuarchi.net/ImageGenerator.axd'].includes(url.pathname)){
   response.writeHead(200,{'Content-Type':'image/png'});response.end(png);return;
  }
  if(url.pathname.endsWith('/Docuarchi/ImageGenerator.axd')){
   response.writeHead(404,{'Content-Type':'text/html'});response.end('Not found');return;
  }
  if(url.pathname.endsWith('.aspx')){
   response.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});response.end('<!doctype html><html><body></body></html>');return;
  }
  response.writeHead(404);response.end();
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();
  const origin='http://127.0.0.1:'+server.address().port;
  for(const prefix of ['/','/Gestor/','/GestionDocumental-Docuarchi.net/']){
   for(const viewer of viewers){
    const markup=new JSDOM(fs.readFileSync(path.join(root,'Docuarchi',viewer),'utf8'));
    const control=markup.window.document.getElementById('noaming');
    assert.ok(control,'control ImageDraw real del ASPX');
    const handler=control.getAttribute('HttpHandlerName');
    assert.equal(control.getAttribute('RenderingMethod'),'HttpHandler');
    markup.window.close();
    await page.goto(origin+prefix+'Docuarchi/'+viewer);
    const observed=page.waitForResponse(response=>new URL(response.url()).pathname.endsWith('ImageGenerator.axd'));
    await page.evaluate(handler=>{
     const image=document.createElement('img');image.id='fixture-generated-tif';
     image.src=handler+'?fixture=a%2Fb%2Bc%3D&version=1';document.body.appendChild(image);
    },handler);
    const response=await observed;
    assert.equal(response.status(),200,viewer+' debe evitar el generador relativo que devuelve 404');
    assert.equal(new URL(response.url()).pathname,prefix+'ImageGenerator.axd');
    assert.equal(new URL(response.url()).search,'?fixture=a%2Fb%2Bc%3D&version=1');
    await page.waitForFunction(()=>{const image=document.getElementById('fixture-generated-tif');return image.complete&&image.naturalWidth>0&&image.naturalHeight>0;});
   }
  }
  assert.equal(requests.filter(request=>request.path.endsWith('ImageGenerator.axd')).length,9);
 }finally{
  await browser.close();await new Promise(resolve=>server.close(resolve));
 }
});

test('DOC-135: el candidato incluye los tres ASPX del visor con entradas unicas de proyecto',()=>{
 for(const viewer of viewers)assert.ok(packager.productAssets.includes('Docuarchi/'+viewer));
 const entries=packager.validateProject(root);
 assert.equal(entries.content,packager.productAssets.length);
});
