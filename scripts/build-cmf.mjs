import {build} from 'vite';
await build({configFile:false,publicDir:false,build:{lib:{entry:'src/cmf/document-editor.js',name:'ProFabXCmf',formats:['iife'],fileName:()=> 'document-engine.js'},outDir:'public/cmf-reference',emptyOutDir:false,minify:true}});
