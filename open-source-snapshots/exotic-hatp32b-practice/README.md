[한국어](README.md) | [English](README.en.md) | [简体中文](README.zh.md)

# EXOTIC 연습 분석: HAT-P-32 b 통과 광도 곡선

NASA Exoplanet Watch의 공식 분석 프로그램 EXOTIC 4.3.1로 공개 연습 자료(HAT-P-32 b, MicroObservatory 6인치 망원경, 2017-12-20 UT, FITS 142장)를 분석한 기록입니다. 연습 자료는 [rzellem/EXOTIC_sampledata](https://github.com/rzellem/EXOTIC_sampledata)에서 받을 수 있고, 이 저장소에는 넣지 않았습니다.

## 결과 요약
| 값 | 이번 분석 | 비교 기준 |
|---|---|---|
| 중심 통과 시각 Tmid (BJD_TDB) | 2458107.71028 ± 0.00095 | 공개 궤도 주기로 예측한 값 2458107.71129 ± 0.00014 |
| 예측과의 차이 (O−C) | −1.5 ± 1.4분 | 결합 표준오차 약 1.1배 |
| 반지름 비 Rp/R* | 0.1591 ± 0.0039 | 사전값 0.1489 ± 0.0006 (약 2.5σ 큼) |
| 통과 깊이 | 2.53 ± 0.13 % | |
| 궤도 경사각 | 89.59 ± 0.85° | |
| 통과 지속 시간 | 0.1316 ± 0.0006일 (약 3.2시간) | |
| 잔차 산포 | 0.57 % | EXOTIC 문서 예시 0.54 % |


### 해석
- 통과 시각은 공개된 궤도 주기 예측과 결합 표준오차 기준 약 1.1σ 차이입니다. 이 비교만으로 전체 분석의 타당성이 검증되지는 않습니다.
- 반지름 비가 사전값보다 조금 큰 것은 EXOTIC이 비교성을 쓰지 않고(“Best Comparison Star: None”) 대기 질량 보정만으로 맞췄기 때문일 가능성이 큽니다.
- EXOTIC 문서의 예시 출력(구버전, 비교성 #2 사용)은 Tmid 2458107.714007 ± 0.000856, Rp/R* 0.1503 ± 0.0009였습니다.

## 오프라인 환경에서 바꾼 점
분석한 환경이 일부 외부 서버에 접속할 수 없어서 `setup/run_exotic_offline.py`에서 세 가지를 바꿨습니다. 인터넷이 되는 일반 PC에서는 필요 없습니다.
1. IERS 지구 자전 자료: astropy에 함께 설치된 파일 사용.
2. 태양계 무게중심 시각 변환: JPL DE430 대신 astropy 내장 천체력 사용(차이 1초 미만).
3. 주연 감광 계수: EXOTIC 공식 문서 예시 출력의 V 대역 값(LD0 1.878, LD1 −3.315, LD2 3.916, LD3 −1.479)을 그대로 사용.

`setup/inits.json` 설정: 천체 사진 위치 풀이(plate solution) 끔(켜면 이미지 한 장이 nova.astrometry.net에 공개로 올라감), AAVSO 비교성 자동 추가 끔, 관측자 코드 비움. 관측 날짜 칸은 EXOTIC 예시 설정의 “17-December-2017”이 그대로라 출력 파일 이름에 그 날짜가 붙었지만, 계산에는 FITS 헤더 시각이 쓰여 결과에는 영향이 없습니다.

## 재현
```bash
pip install exotic==4.3.1
git clone https://github.com/rzellem/EXOTIC_sampledata sampledata   # HatP32Dec202017 폴더가 들어 있음
cd setup
python -I run_exotic_offline.py -red inits.json -ov
```
`inits.json`의 FITS 폴더(`../sampledata/HatP32Dec202017`)와 저장 폴더(`./out`)는 자기 환경에 맞게 바꾸세요.

## 이 결과는 제출용이 아닙니다

이 자료는 HAT-P-32 b 공개 예제의 재현 연습이며 새 관측 결과 또는 AAVSO 제출물이 아닙니다. 공개본에는 `setup/inits.json`, `setup/run_exotic_offline.py`, `results/final_params.json`만 포함합니다. 관측 원본, 시야·광도 곡선 이미지, 실행 로그, AAVSO 형식 출력은 포함하지 않습니다.

## 라이선스

원본 스크립트와 문서는 MIT이며, 설정은 EXOTIC 4.3.1 예제에서 각색했습니다. `THIRD-PARTY-EXOTIC-LICENSE.txt`에 업스트림 저작권 고지를 보존했습니다. 관측 자료에는 이 저장소의 MIT 라이선스가 적용되지 않습니다.
