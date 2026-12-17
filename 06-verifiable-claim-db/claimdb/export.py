"""검증된 레코드를 schema.org/ClaimReview JSON-LD로 내보낸다.

ClaimReview는 판정을 발표하는 형식이므로 판정이 난 레코드(supported, contradicted,
mixed)만 내보낸다. 계산만 재현했거나(arithmetic_only) 출처를 아직 보지 않은
(unverified) 레코드는 빼고, 그 수를 함께 알려 준다.
Google 검색은 2025년부터 ClaimReview 표시를 단계적으로 중단했지만, Google Fact Check
Explorer와 다른 팩트체크 도구는 이 형식을 계속 읽는다.
"""
RATING = {
    # 숫자 척도는 Google 문서의 예시(1=거짓 … 5=사실)를 따르되, 문구(alternateName)를 함께 둔다.
    "supported": (5, "재현됨: 계산과 출처가 주장과 일치"),
    "mixed": (3, "쟁점 병기: 근거와 반론이 함께 있음"),
    "contradicted": (1, "재현 안 됨: 계산 또는 출처가 주장과 다름"),
}

DEFAULT_BASE = "https://github.com/ohhyeongeun/cognitive-resource-project/blob/main/06-verifiable-claim-db/claimdb/claims/"
PUBLISHER = "인지자원 확충 프로젝트 6: 검증 가능한 주장 DB (시제품)"


def to_claimreview(claim, date, base_url=DEFAULT_BASE):
    value, label = RATING[claim["status"]]
    appearances = [
        {"@type": "CreativeWork", "url": s["source_uri"]}
        for s in claim["sources"] if s["role"] == "claimed_in" and s.get("source_uri")
    ]
    item = {"@type": "Claim", "text": claim["text"]}
    if appearances:
        item["appearance"] = appearances
    return {
        "@context": "https://schema.org",
        "@type": "ClaimReview",
        "url": f"{base_url}{claim['_file']}#{claim['claim_id']}",
        "identifier": claim["claim_id"],
        "claimReviewed": claim["text"],
        "datePublished": date,
        "author": {"@type": "Organization", "name": PUBLISHER},
        "itemReviewed": item,
        "reviewRating": {
            "@type": "Rating",
            "ratingValue": value,
            "bestRating": 5,
            "worstRating": 1,
            "alternateName": label,
        },
    }


def export(claims, date, base_url=DEFAULT_BASE):
    reviews = [to_claimreview(c, date, base_url) for c in claims if c["status"] in RATING]
    skipped = [c["claim_id"] for c in claims if c["status"] not in RATING]
    return reviews, skipped
