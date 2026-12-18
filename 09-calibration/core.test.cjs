const test=require('node:test'),assert=require('node:assert/strict'),C=require('./core');
const t=Date.parse('2030-01-01T00:00:00Z'),hour=3600000;
function row(p=80,o=1){return {id:'r1',question:'베타를 공개하는가?',criteria:'정식 다운로드 링크가 열리면 예',due:'2030-01-01',
  updates:[{at:t,p,against:'승인 지연'}],decision:{at:t+2*hour,result:o,evidence:'공개 기록'},review:null};}
test('KST 마감은 배타적이고 비정상 날짜를 거부한다',()=>{
  assert.equal(C.end('2030-01-01'),t+15*hour);assert.throws(()=>C.end('2030-02-30'));
  const a=row();a.updates[0].at=C.end(a.due);assert.throws(()=>C.cleanRow(a));
});
test('브라이어 기준선과 경계를 검산한다',()=>{
  assert.equal(C.score(50,0),.25);assert.equal(C.score(50,1),.25);
  assert.equal(C.score(100,0),1);assert.equal(C.score(0,0),0);
  assert.throws(()=>C.score(101,1));assert.throws(()=>C.score(50,true));
});
test('시간가중: 최초 0.25 한 시간, 변경 후 0 두 시간',()=>{
  const a=row(50,1);a.decision.at=t+3*hour;
  a.updates.push({at:t+hour,p:100,against:'남은 위험'});const m=C.metrics(C.cleanRow(a));
  assert.equal(m.last,0);assert.equal(m.weighted,.25/3);
});
test('시간가중은 마감 뒤 구간을 넣지 않는다',()=>{
  const a=row(50,1);a.updates.push({at:t+5*hour,p:100,against:'반증'});a.decision.at=t+30*hour;
  assert.equal(C.metrics(C.cleanRow(a)).weighted,.25/3);
});
test('50% 기준의 개선율은 0, 빈 결과는 미계산',()=>{
  assert.equal(C.summarize([row(50)]).skill,0);assert.equal(C.summarize([]).skill,null);
  assert.equal(C.summarize([row(100,0)]).skill,-3);
});
test('양끝 구간과 가중 교정 오차',()=>{
  const s=C.summarize([row(0,0),row(100,1),row(90,0)]);
  assert.equal(s.bins[0].n,1);assert.equal(s.bins[9].n,2);assert.ok(Math.abs(s.ece-.3)<1e-12);
});
test('미해결과 판정 불가는 통계에서 제외',()=>{
  const a=row(),b=row();a.decision=null;b.decision.result='void';
  assert.equal(C.summarize([a,b]).n,0);
});
test('중복 키, 부정확한 순서와 결과 전 복기를 거부한다',()=>{
  const a=row();assert.throws(()=>C.validate({version:1,rows:[a,a]}));
  a.updates.push({...a.updates[0]});assert.throws(()=>C.cleanRow(a));
  const b=row();b.decision=null;b.review={tag:'기타',note:'복기'};assert.throws(()=>C.cleanRow(b));
  const d=row();d.decision.at=d.updates[0].at;assert.throws(()=>C.cleanRow(d));
});
test('CSV는 한국어 BOM·인용과 수식 방지를 적용한다',()=>{
  const a=row();a.question='=SUM(2,3)';a.criteria='보고서 "확인"';
  const c=C.csv([a]);assert.ok(c.startsWith('\uFEFF'));assert.ok(c.includes('"\'=SUM(2,3)"'));assert.ok(c.includes('"보고서 ""확인"""'));
});
