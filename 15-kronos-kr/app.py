import streamlit as st
import pandas as pd
from research import run, load, metrics

st.set_page_config(page_title="Kronos-KR", layout="wide")
st.title("Kronos-KR · 일봉 예측 실험실")
st.caption("이전 종가 기준 신호 → 다음 시가 매수 → 당일 종가 청산 | 연구용")
mode = st.sidebar.radio("입력", ["합성 예제", "Yahoo Finance", "CSV"])
src = "demo"
if mode == "CSV":
    src = st.sidebar.file_uploader("첫 열은 거래일", type="csv")
elif mode == "Yahoo Finance":
    src = st.sidebar.text_input("종목 코드", "005930.KS")
else:
    st.warning("합성 데이터입니다. 실제 투자 성과와 무관합니다.")
names = st.sidebar.multiselect(
    "모델",
    ["walk", "drift", "arima", "xgb", "lstm", "mini", "small", "base"],
    ["walk", "drift"],
)
days = st.sidebar.slider("평가 거래일", 1, 120, 30)
bps = st.sidebar.number_input("편도 비용 (bp)", 0, 500, 10)
samples = st.sidebar.slider("Kronos 경로 수", 1, 50, 5)
if st.button("비교 실행", type="primary") and src and names:
    try:
        d = load(src)
        results = {n: run(d, n, days=days, bps=bps, samples=samples) for n in names}
        st.dataframe(pd.DataFrame({n: metrics(a) for n, a in results.items()}).T)
        st.subheader("비용 차감 후 자산 추이 · 초기값 1")
        st.line_chart(pd.DataFrame({n: a.equity for n, a in results.items()}))
        for n, a in results.items():
            st.subheader(n + " · 실제 종가와 예측")
            st.line_chart(a[["actual", "prediction", "q10", "q90"]])
            st.download_button(
                n + " CSV 저장",
                a.to_csv().encode("utf-8-sig"),
                n + ".csv",
                on_click="ignore",
            )
    except Exception as exc:
        st.error(str(exc))
