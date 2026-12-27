const areas=['빈출 어휘','문법','짧은 독해'],levels=['기초','기본','도전'];
const raw=[
[
['Please ___ your attendance by Friday.','confirm|borrow|repair|divide','참석 여부를 확인해 달라는 요청이므로 confirm이 알맞습니다.'],
['Customers may request a ___ for damaged goods.','refund|route|shift|salary','파손 상품에 대해 요청하는 것은 환불을 뜻하는 refund입니다.'],
['The morning workshop ___ at nine.','starts|start|starting|to start','주어 workshop은 단수이고 정해진 일정이므로 현재형 starts를 씁니다.'],
['Please place the documents ___ the desk.','on|during|into|among','서류를 책상 위에 놓는 상황이므로 on을 씁니다.'],
['The café closes at {t} today. Please place your order before then.','카페 마감 시각은 언제입니까?','{t}|{u}|{v}|{w}','첫 문장 closes at 뒤에 오늘의 마감 시각이 나옵니다.'],
['Staff meeting: {place}. Please bring your notebook.','참석자가 가져와야 하는 것은 무엇입니까?','공책|신분증|영수증|명함','bring your notebook은 공책을 가져오라는 뜻입니다.']
],[
['Our team will ___ the survey results before the meeting.','review|reserve|replace|renew','조사 결과를 검토한다는 뜻으로 review를 씁니다.'],
['The shipment was ___ because of heavy snow.','delayed|enclosed|approved|installed','폭설로 배송이 지연되었다는 흐름이므로 delayed가 맞습니다.'],
['Employees must complete the form before ___ the office.','leaving|leave|left|leaves','전치사 before의 목적어 자리에 동명사 leaving이 옵니다.'],
['The technician who checks the machines ___ here every Monday.','works|work|working|to work','주어는 단수 technician입니다. 관계절 뒤 본동사는 works입니다.'],
['The training session was originally scheduled for {u}. It will now begin at {t} in {place}.','변경된 교육 시작 시각은 언제입니까?','{t}|{u}|{v}|{w}','originally는 원래 일정을, now begin at은 변경된 일정을 알려 줍니다.'],
['Visitors must show identification at reception. Staff will then escort them to {place}.','방문객이 먼저 해야 할 일은 무엇입니까?','신분증 제시|교육실 입장|직원 호출|예약 변경','then이 행동 순서를 나타냅니다. 먼저 접수처에서 신분증을 제시합니다.']
],[
['The supplier offered a discount to ___ us for the inconvenience.','compensate|accompany|notify|convince','compensate someone for는 누군가에게 어떤 일에 대해 보상한다는 표현입니다.'],
['The estimate is ___ and may change after inspection.','tentative|mandatory|permanent|overdue','점검 후 바뀔 수 있다는 단서가 잠정적이라는 뜻의 tentative와 연결됩니다.'],
['Only after the inspection ___ the manager authorize payment.','did|was|has|is','Only after로 시작하는 부사구가 앞에 오면 주어와 조동사가 도치됩니다. 동사원형 authorize와 쓰이는 것은 did입니다.'],
['The equipment, along with its accessories, ___ covered by the warranty.','is|are|have|were','주어는 불가산명사 equipment입니다. along with 이하가 추가되어도 단수 동사 is를 씁니다.'],
['Orders received before {t} ship today. Orders received at or after that time ship tomorrow. Your order arrived exactly at {t}.','해당 주문은 언제 발송됩니까?','내일|오늘 오전|오늘 오후|다음 주','at or after에는 기준 시각과 정확히 같은 시각도 포함됩니다.'],
['The briefing will be held in {place} unless the projector fails. In that case, a video link will be emailed. The projector has just stopped working.','참석자는 무엇을 확인해야 합니까?','이메일의 접속 링크|인쇄된 회의록|새 좌석 번호|장비 대여료','In that case는 영사기 고장을 가리킵니다. 고장이 발생했으므로 이메일로 보낼 링크를 확인합니다.']
]];
const extra=[
[['We need to ___ a room for the interview.','reserve|return|repeat|remove','방을 예약하다는 reserve a room입니다.'],['Lunch is ___ for all employees today.','free|late|full|busy','직원에게 점심이 무료로 제공된다는 의미로 free가 알맞습니다.'],['The assistants ___ ready for the meeting.','are|is|am|be','복수 주어 assistants에는 are를 씁니다.'],['She sent ___ email yesterday.','an|a|many|these','모음 소리로 시작하는 단수 명사 email 앞에는 an을 씁니다.']],
[['Please ___ your receipt as proof of purchase.','retain|attend|advise|reduce','구매 증빙으로 영수증을 보관하라는 뜻입니다.'],['The new branch is within walking ___ of the station.','distance|notice|purpose|access','within walking distance는 걸어갈 수 있는 거리라는 표현입니다.'],['Our office has operated here ___ 2018.','since|for|during|while','시작 시점 앞에는 since가 옵니다.'],['The proposal was ___ approved.','unanimously|unanimous|unanimity|unify','동사 approved를 수식하는 부사 unanimously가 필요합니다.']],
[['We need a ___ plan in case the venue closes.','contingency|revenue|payroll|warranty','비상 상황에 대비하는 계획을 contingency plan이라고 합니다.'],['Admission fees will be ___ for registered volunteers.','waived|withheld|withdrawn|wasted','수수료를 면제한다는 뜻으로 waive를 씁니다.'],['Had the client called earlier, we ___ the booking.','could have changed|will change|are changing|can change','Had the client called는 과거 사실과 다른 조건을 나타내므로 could have와 과거분사가 어울립니다.'],['Each of the reports ___ a detailed forecast.','contains|contain|containing|have contained','주어 each는 단수 취급하므로 contains가 알맞습니다.']]];
function makeSet(day,level){let n=Math.floor(Date.parse(day+'T00:00:00Z')/86400000),times=['9:00','10:30','11:00','14:30','15:00','16:30','17:00'],place=['Room A','Room B','the main hall','the library'][n%4];let sub=s=>s.replaceAll('{place}',place).replace(/\{([tuvw])\}/g,(_,c)=>times[(n+'tuvw'.indexOf(c))%7]);return raw[level].map((r,i)=>{if(i<4&&(n>>i)%2)r=extra[level][i];let read=i>=4,opts=sub(r[read?2:1]).split('|'),answer=opts[0],shift=(n+i)%4;return {id:day+'-'+level+'-'+i,area:areas[Math.floor(i/2)],level,pass:sub(r[0]),ask:read?r[1]:'빈칸에 들어갈 알맞은 말을 고르세요.',opts:opts.slice(shift).concat(opts.slice(0,shift)),answer,why:r.at(-1)}})}
