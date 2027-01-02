/* 예시 문제. 새 문제는 같은 모양으로 추가하면 됩니다.
 * check: 학습자 답에 들어 있으면 '스스로 맞힘'으로 보는 핵심어(선택). 없으면 채점하지 않습니다. */
(function (root) {
  var PROBLEMS = [
    {
      id: 'py-await',
      title: '비동기 함수가 기다리지 않는 이유',
      area: '소프트웨어',
      prompt: '아래 코드를 실행하면 "끝"이 1초 뒤가 아니라 바로 찍히고 경고가 하나 나옵니다. 왜 그런지, 어떻게 고칠지 적어 보세요.\n\nimport asyncio\n\nasync def main():\n    asyncio.sleep(1)\n    print("끝")\n\nasyncio.run(main())',
      hints: [
        'asyncio.sleep(1) 은 무엇을 돌려주나요? 함수를 "호출"한 것과 "실행을 기다린" 것은 같을까요?',
        '코루틴 객체는 누군가 기다려 줘야(await) 이벤트 루프가 실제로 실행합니다.',
        '경고 문구는 "coroutine ... was never awaited" 입니다. 이 문장을 그대로 해석해 보세요.'
      ],
      check: ['await'],
      answer: 'asyncio.sleep(1) 은 코루틴 객체만 만들고 실행되지 않습니다. await asyncio.sleep(1) 로 기다려야 1초 쉰 뒤 "끝"이 찍히고, 경고(coroutine was never awaited)도 사라집니다.'
    },
    {
      id: 'fiscal-pb',
      title: '부채비율을 유지하는 기초재정수지',
      area: '학술·연구',
      prompt: '국가채무 비율 b = 50%(GDP 대비), 명목금리 r = 3%, 명목성장률 g = 2%입니다. 부채비율을 그대로 유지하려면 기초재정수지가 GDP 대비 몇 % 흑자여야 할까요? 식과 함께 적어 보세요. (식: pb* = (r − g) / (1 + g) × b)',
      hints: [
        '금리가 성장률보다 높으면 빚이 경제보다 빨리 불어납니다. 그 차이를 메우는 것이 기초흑자입니다.',
        'r − g 는 0.01, 1 + g 는 1.02 입니다.',
        '0.01 / 1.02 × 50 을 소수 둘째 자리까지 계산해 보세요.'
      ],
      check: ['0.49'],
      answer: 'pb* = 0.01 / 1.02 × 50 ≈ 0.49. GDP 대비 약 0.49% 기초흑자가 필요합니다. r < g 라면 반대로 기초적자여도 비율이 유지될 수 있습니다.'
    },
    {
      id: 'py-sum',
      title: '합계가 조금씩 모자란 반복문',
      area: '소프트웨어',
      prompt: '아래 함수는 [3, 4, 5] 를 넣으면 12 가 아니라 9 를 돌려줍니다. 무엇이 빠졌는지 가설을 적어 보세요.\n\ndef total(xs):\n    s = 0\n    for i in range(1, len(xs)):\n        s += xs[i]\n    return s',
      hints: [
        '9 와 12 의 차이는 얼마인가요? 그 수는 리스트의 어디에 있나요?',
        'range(1, n) 이 만드는 첫 번째 숫자는 무엇인가요?',
        '파이썬 리스트의 첫 원소 번호는 0 입니다.'
      ],
      check: ['range(len(xs))', 'xs[0]', '첫 번째', '첫번째', '첫 원소', '0번', '0부터'],
      answer: 'range(1, len(xs)) 가 0번 원소(3)를 건너뜁니다. range(len(xs)) 로 고치거나 sum(xs) 를 쓰면 12 가 나옵니다.'
    },
    {
      id: 'dice-7',
      title: '두 주사위의 합이 7일 확률',
      area: '교육·학습',
      prompt: '공정한 주사위 두 개를 던질 때 두 눈의 합이 7이 될 확률은 얼마일까요? 어떻게 셌는지도 적어 보세요.',
      hints: [
        '가능한 모든 경우는 몇 가지인가요? 두 주사위를 구별해서 세어 보세요.',
        '합이 7이 되는 (첫째, 둘째) 쌍을 모두 적어 보세요.',
        '(1,6) 부터 시작해서 첫째 눈을 하나씩 늘려 보세요.'
      ],
      check: ['1/6', '6/36', '0.166', '0.167', '16.7'],
      answer: '전체 36가지 중 (1,6) (2,5) (3,4) (4,3) (5,2) (6,1) 의 6가지이므로 6/36 = 1/6 입니다.'
    }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = PROBLEMS;
  else root.LEARNER_PROBLEMS = PROBLEMS;
})(typeof window !== 'undefined' ? window : this);
