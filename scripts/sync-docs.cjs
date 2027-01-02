const fs=require('node:fs');
const path=require('node:path');

const root=path.resolve(__dirname,'..');
const source=path.join(root,'dist');
const target=path.join(root,'docs');
const files=['game-operations.js','action-workspace.js','working-table.js','working-table.css','action-card-face.js','action-card-face.css','automa-cards.js','automa-cards.css','physical-tokens.css','vote-presentation.js','vote-presentation.css','game-random.js','table-panels.css','game-log.js','game-log.css','scene-motion-model.js','scene-playback.js','scene-playback.css','automa-report.js','automa-report-ui.js','automa-report.css','currency-ui.js','save-codec.js','company-art.js','company-cards.js','company-cards.css','solo-info.js','table-info.js','table-info.css','table-stage.js','table-stage.css','table-play.js','table-trade.js','table-deals.js','table-exports.js','table-politics.js','tabletop.js','state-data.js','state.js','state-ui.js','middle-ai-cards.js','middle-automa.js','middle-automa-ui.js','actions-ui.js','assignment-ui.js','middle-cards.js','middle-cards-ui.js','middle.js','middle-ui.js','action-card-data.js','player-cards.js','player-cards-ui.js','index.html','app.js','boards.js','capitalist.js','companies.js','engine.js','judge.js','style.css'];
for(const file of fs.readdirSync(path.join(source,'company-art')).sort())files.push('company-art/'+file);
const check=process.argv.includes('--check');
const differences=[];

for(const file of files){
  const from=path.join(source,file),to=path.join(target,file);
  const sourceContent=fs.readFileSync(from);
  const same=fs.existsSync(to)&&sourceContent.equals(fs.readFileSync(to));
  if(!same)differences.push(file);
  if(!check&&!same){fs.mkdirSync(path.dirname(to),{recursive:true});fs.writeFileSync(to,sourceContent);}
}

if(check&&differences.length){
  console.error(`docs/ が dist/ と一致しません: ${differences.join(', ')}`);
  process.exitCode=1;
}else if(check){
  console.log('PASS docs/ matches dist/');
}else{
  console.log(differences.length?`Updated docs/: ${differences.join(', ')}`:'docs/ is already up to date');
}
