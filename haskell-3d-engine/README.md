# Haskell3D

외부 렌더링 API 없이 순수 하스켈로 작성한 CPU 기반 3D 렌더러입니다. 작은 샘플 엔진이나 렌더링 실습의 출발점으로 쓸 수 있습니다.

## 실행

GHC와 Cabal이 필요합니다. GHC 기본 배포에 포함된 패키지 외에는 별도 런타임 의존성이 없습니다.

```sh
cabal run haskell3d -- frame demo.ppm 32
cabal run haskell3d -- sequence frames 30
cabal run haskell3d -- obj examples/pyramid.obj pyramid.ppm
cabal test
```

`frame`은 두 큐브와 격자 바닥을 렌더링합니다. `sequence`는 360도를 등분한 PPM 프레임을 출력합니다. PPM을 지원하는 이미지 뷰어로 열거나, ImageMagick이 있다면 `magick demo.ppm demo.png`로 변환하세요.

Cabal 없이 빌드할 수 있습니다.

```sh
mkdir -p .build/app .build/test
ghc -O2 -Wall -isrc -outputdir .build/app --make app/Main.hs -o .build/haskell3d
ghc -O2 -Wall -isrc -outputdir .build/test --make test/Main.hs -o .build/engine-tests
./.build/engine-tests
./.build/haskell3d frame demo.ppm
```

## 엔진 구조

- `Engine.Math`: 3차원 벡터, 회전, look-at 카메라. 카메라 좌표에서 앞쪽은 +Z입니다.
- `Engine.Render`: 6면 절두체 클리핑 → 원근 투영 → 삼각형 래스터화 → 픽셀 단위 깊이 비교. 화면 공간에서 역깊이 `1/z`를 보간합니다. 출력은 이진 PPM P6입니다.
- `Engine.Mesh`: 큐브 생성, OBJ 파서와 모델 크기 정규화. OBJ는 정점 위치, 양수/음수 인덱스, 볼록 다각형만 지원합니다. MTL·텍스처·스무스 노멀은 읽지 않습니다.
- 라이브러리에서 카메라, 삼각형 목록, 조명 방향, 이미지 크기(최대 2048×2048)를 조합할 수 있습니다. 데모 CLI는 880×560입니다.

방향광과 주변광의 단순한 면 단위 음영을 씁니다. GPU 가속, 실시간 창, 물리, 텍스처, 그림자, 안티앨리어싱은 포함하지 않습니다. 복잡한 장면을 위한 성능 최적화 엔진이 아닙니다.

Apache-2.0.
