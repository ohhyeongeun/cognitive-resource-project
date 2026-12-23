# 저승지도 3D · 02:17, 명부에 없는 집
제주 설화에서 출발한 브라우저용 1인칭 추리 게임. 가상의 현대 제주 썰물마을에서 지번, 거주 증언, 음성메시지를 대조합니다.
마을 입구 왼쪽 기록함에는 일제강점기 지적 기록 형식에서 착안한 가상 문서, 해방 이후 제주4·3 시기를 돌아보는 가상의 가족 기록, 현재 현장 기록이 있습니다. 두 시기를 직접 인과로 연결하지 않으며, 문서·인물·마을은 실제 기록을 옮긴 것이 아닙니다. [역사와 민속 자료](site/references.html#history)에서 참고 출처를 확인할 수 있습니다.

## 로컬 실행
이 폴더에서 Node.js/npm과 Python 3으로 다음을 실행합니다.

```sh
npm ci
npm run build
npm test
python -m http.server 8080 --bind 127.0.0.1 --directory site
```

브라우저에서 http://127.0.0.1:8080/ 접속. PC는 WASD·마우스·E, 휴대폰은 화면 이동 버튼·드래그·살펴보기. 이전 2D판은 /classic.html입니다. 저장은 브라우저 내부에만 남습니다. 배포는 빌드 이후 site/를 정적 호스팅에 올리는 방식입니다. 런타임 CDN은 사용하지 않습니다.

## 소스
- `site/game.mjs`: 탐색, 대화, 판정
- `site/history.mjs`: 기록함의 가상 문서와 검토 규칙
- `site/models.mjs`, `site/modern-models.mjs`, `site/people.mjs`: 자체 제작 건축·소품·인물 모델
- `site/software.mjs`: WebGL 2를 시작하지 못할 때 같은 장면을 그리는 소프트웨어 모드

자체 소스는 [상위 저장소 라이선스](../LICENSE), Three.js 0.180.0은 별도 MIT 라이선스(빌드 후 `site/vendor/THREE-LICENSE.txt`)입니다. 외부 기관의 원문과 사진은 재배포하지 않습니다.
