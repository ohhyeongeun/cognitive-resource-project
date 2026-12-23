# Kronos-KR

한국 주식 일봉의 다음 거래일 종가 예측을 비교하는 독립 연구 도구입니다. [Kronos](https://github.com/shiyu-coder/Kronos)의 비공식 응용 프로젝트입니다. [영문 실험 보고서](REPORT.md)에서 삼성전자 60거래일 실험의 가정과 한계를 확인하세요.

## 공개본 0.1.1

필수 열과 중복 열 이름을 검사하고, 빈 배열·다차원·비양수 예측을 명시적으로 거절합니다. 저장소에는 소스, 합성 예제, 검증 코드와 실험 기록만 포함합니다. 과거 삼성전자 실험은 참고 기록이며 이 공개본의 합성 테스트는 모델 성능이나 수익을 검증하지 않습니다.

## 빠른 실행

Python 3.12 가상환경에서 다음을 실행합니다. 합성 예제는 모델 다운로드 없이 실행됩니다.

```bash
python -m pip install -r requirements.txt
python -m unittest
python research.py
python -m streamlit run app.py
```

웹 화면에서 합성 예제, Yahoo Finance 종목 코드 또는 CSV를 선택합니다. CSV 첫 열은 오름차순 거래일, 나머지는 open, high, low, close, volume입니다. amount는 선택이며 없으면 Kronos가 거래량과 네 가격의 평균을 곱해 근사합니다. 가격은 일관된 조정 기준을 사용하세요. 누락된 거래일은 채우지 않으므로 거래소 달력과 대조하세요.

## 모델 실험

```bash
git clone https://github.com/shiyu-coder/Kronos.git upstream
python -m pip install -r model-requirements.txt
export PYTHONPATH="$PWD/upstream"
export OMP_NUM_THREADS=1 MKL_NUM_THREADS=1
python research.py --source 005930.KS --models walk drift arima xgb lstm mini small base --days 60 --samples 5 --bps 10
```

PowerShell에서는 export 두 줄 대신 아래를 사용합니다.

```powershell
$env:PYTHONPATH = "$PWD/upstream"
$env:OMP_NUM_THREADS = "1"
$env:MKL_NUM_THREADS = "1"
```

최초 실행 시 Hugging Face NeoQuasar에서 가중치를 받습니다. 로컬 실행 시 KR_MODEL_ROOT를 Kronos-mini, Kronos-Tokenizer-2k 등 모델 폴더의 상위 경로로 지정합니다. 외부 코드·가중치 및 시세 이용에는 각 제공자의 조건이 적용됩니다.

- Yahoo 모드는 최근 2년의 수정주가를 요청하고 현지 당일을 제외합니다. 재현 실험에는 고정 CSV를 사용하세요.
- results 아래 실행별 폴더에 입력, 설정, 모델별 일별 결과와 국면별 요약을 저장합니다. 매일 장 마감 후 데이터 확정 시점에 맞춰 운영체제 작업 스케줄러로 명령을 실행할 수 있습니다. 당일 자료는 완성된 CSV로 제공하세요.
- 다음 거래일이 2026-12-17이며 마지막 관측일이 2026-12-16인 파일의 예시는 `python forecast.py bars.csv 2026-12-17 --samples 20`입니다. 거래일은 직접 확인하세요. q10과 q90은 생성 표본의 분위수이며 보장된 신뢰구간이 아닙니다.
- 종목별 결과 파일 두 개를 `python portfolio.py 0.6=A.csv 0.4=B.csv > combined.csv`로 결합합니다. 동일 날짜의 장중 전략에 매일 고정 비율을 배정합니다. 실제 계좌 연결이나 주문 기능은 없습니다.
- hit는 하락·보합·상승 3분류 일치율입니다. walk는 항상 보합을 예측합니다. gross와 net은 누적 수익률, MDD는 최대낙폭입니다. 소수 0.01이 1%입니다.

연구용 소프트웨어입니다. 단일 종목의 짧은 실험으로 수익성을 일반화할 수 없습니다. 기여 시 개인 금융자료와 원시 시세를 커밋하지 마세요.

한국 주식 일일 보고서는 한국 시간 18시 이후 `python daily.py 005930.KS --models walk drift mini`로 실행합니다. 오늘 일봉이 없으면 건너뜁니다. 공급자의 일봉 확정 여부는 별도로 확인하세요. 예약 실행은 기본적으로 꺼져 있습니다.
