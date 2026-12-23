const assert=require('node:assert/strict'),html=require('fs').readFileSync(__dirname+'/index.html','utf8');
const scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
scripts.forEach(s=>new Function(s));
const E=require('node:vm').runInNewContext(scripts[0]+';Engine');
for(let n=2;n<=5;n++){
 const s=E.createGame({size:9,players:Array.from({length:n},(_,i)=>({color:i+1}))});
 E.play(s,0);assert.equal(s.board[0],1);assert.equal(E.currentColor(s),2);
 E.play(s,0);assert.equal(E.currentColor(s),2);
 E.undo(s);assert.equal(s.board[0],0);
 for(let i=0;i<n;i++)E.pass(s);
 assert.notEqual(s.phase,'play');
}

// Rejected actions leave the move log, turn, board and undo history unchanged.
const game=E.createGame({size:9,players:[{color:1},{color:2},{color:3}]});
for(const move of [1.5,NaN,'1',-1,81]){
 assert.equal(E.play(game,move).reason,'range');
 assert.equal(game.moveNo,0); assert.equal(game.history.length,0);
 assert.equal(E.currentColor(game),1); assert.equal(game.board.every(x=>x===0),true);
}
assert.equal(E.resign(game,5),false); assert.equal(game.moveNo,0);
E.play(game,0); E.play(game,1); E.play(game,2); E.play(game,40); E.play(game,9);
assert.equal(game.board[0],0);
assert.equal(game.captures[1]+game.captures[2]+game.captures[3],1);
E.undo(game);assert.equal(game.board[0],1);
console.log('PASS: 2–5 players, invalid actions, capture and undo');
