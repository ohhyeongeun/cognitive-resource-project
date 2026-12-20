# Market 12
가상의 1,000만 원으로 12개월을 운용하는 오프라인 투자 교육 게임. 주식·전기차 산업·비트코인 등이 나오지만 시세와 시나리오는 합성이다. 실제 자산, 계좌, 주문, 결제, 추천이 없다.

- [English & 简体中文 player guide](PLAYER-GUIDE.en-zh-CN.md)
- 웹: `dist/index.html`을 브라우저에서 열거나 `python3 -m http.server 8000 -d dist` 후 로컬에서 실행.
- 테스트: `node --test market-test.cjs`
- Android: JDK, Android SDK의 API 36 android.jar 및 호환 Build Tools, bundletool 필요. `ANDROID_JAR`, `BUILD_TOOLS`, `BUNDLETOOL_JAR`를 지정하고 `bash android/build.sh` 실행. 선택적 테스트 APK에는 로컬 테스트 키가 필요하다. 배포 키는 포함하지 않는다. Play Store 등록본은 아니다.
- 재배포: 이 디렉터리의 코드와 자체 제작 아이콘은 Apache-2.0. 개인 설정, 저장 데이터, 빌드 산출물, 저장소 이력을 포함하지 않는다.
