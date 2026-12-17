const test = require("node:test");
const assert = require("node:assert/strict");
const M = require("./model.js");
const board=()=>({...M.empty(),topic:"도서관 운영시간 조정"});
const node=(id,parent,kind="rebuttal",text="근거")=>({id,parent,kind,text});
test("정상 자료와 중첩된 항목의 JSON 왕복",()=>{
  const root=M.add(board(),null,"pro","연장 필요");
  const reply=M.add(root,root.nodes[0].id,"assumption","추가 인력이 필요");
  assert.deepEqual(M.parse(JSON.stringify(reply)),reply);
  assert.equal(root.nodes.length,1);
});
test("의제·노드 유형·결정 이유 검증",()=>{
  assert.throws(()=>M.add(M.empty(),null,"pro","누락"),/의제가 필요/);
  assert.throws(()=>M.add(board(),null,"assumption","잘못된 위치"),/위치/);
  assert.throws(()=>M.validate({...board(),decision:{outcome:"adopted",reason:" ",review:""}}),/판단 이유/);
});
test("허용 범위를 넘는 텍스트와 파일, 스키마 버전 거부",()=>{
  assert.throws(()=>M.add(board(),null,"pro","가".repeat(601)),/길이/);
  assert.throws(()=>M.parse("한".repeat(350000)),/1 MiB/);
  assert.throws(()=>M.parse("{??"),/JSON/);
  assert.throws(()=>M.validate({...board(),version:2}),/버전/);
  assert.throws(()=>M.parse('{"version":1,"topic":"","criteria":"","nodes":[],"decision":{"outcome":"pending","reason":"","review":""},"__proto__":{}}'),/형식/);
});
test("누락된 상위 항목, 같은 ID, 순환 관계 차단",()=>{
  assert.throws(()=>M.validate({...board(),nodes:[node("n1","n2")]}),/누락/);
  assert.throws(()=>M.validate({...board(),nodes:[node("n1",null,"con"),node("n1",null,"pro")]}),/중복/);
  assert.throws(()=>M.validate({...board(),nodes:[node("n1","n2"),node("n2","n1")]}),/순환/);
});
test("이미 작성된 상위 항목이 파일에서 뒤에 와도 복원, 깊이 및 총량 제한",()=>{
  const root=node("n1",null,"con");
  assert.equal(M.validate({...board(),nodes:[node("n2","n1"),root]}).nodes.length,2);
  const deep=[root,...Array.from({length:6},(_,i)=>node("n"+(i+2),"n"+(i+1)))];
  assert.throws(()=>M.validate({...board(),nodes:deep}),/6단계/);
  const many=Array.from({length:151},(_,i)=>node("n"+(i+1),null,"pro"));
  assert.throws(()=>M.validate({...board(),nodes:many}),/150개/);
});
