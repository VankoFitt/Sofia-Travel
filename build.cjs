const fs=require('fs'),dict=require('./english.json')
for(const file of ['index.html','ui.js','routes.js']){
 let src=fs.readFileSync('dist/'+file,'utf8')
 let out=src.replace(/[а-яА-Я][а-яА-Я0-9 ,.…•№+–„“·-]*/g,k=>dict[k]||k)
 if(file==='index.html')out=out.replace('lang="bg"','lang="en"').replace('const en=false','const en=true').replace('>EN<','>BG<').replace('src=ui.js','src=en-ui.js').replace('src=routes.js','src=en-routes.js').replace(/<script id=redirect>.*?<\/script>/,'')
 if(file==='ui.js')out=out.replace('„Find route','Find route').replace("name=s=>esc(s)","name=s=>esc(latin(s))").replace('norm(s.n).includes(text)','(norm(s.n).includes(text)||norm(latin(s.n)).includes(text))').replace("S[v.next].n,false","latin(S[v.next].n),false").replace("S[v.terminal].n,false","latin(S[v.terminal].n),false")
 fs.writeFileSync('dist/'+(file==='index.html'?'en.html':'en-'+file),out)
}
