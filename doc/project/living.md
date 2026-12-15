# 눈 위의 왈츠

〈바이올린 연주자〉 한 점을 위한 개인 감상용 브라우저 샘플이다. 마르크 샤갈의 도판 위에 강아지와 눈, 음악을 더한 창작 연출이다. Windows에서는 Unity가 재생한다. 웹에서는 Unity 홀 위의 확대 화면에서 브라우저가 재생한다. 도판을 포함한 HTML과 캡처는 배포하지 않는다.

## 관람

Violin.html을 Edge 또는 Chrome으로 연 뒤 ‘음악과 함께 감상’을 누른다. 그림을 클릭하면 전체 화면이 되고 조작부가 잠시 뒤 사라진다. 마우스를 움직이면 조작부가 다시 나타난다. 전체 화면을 빠져나오면 네 종류의 소리를 따로 조절할 수 있다.

| 키 | 기능 |
| --- | --- |
| Space | 움직임과 소리를 함께 멈추거나 이어 보기 |
| O | 도판과 창작 장면 전환 |
| F | 전체 화면 전환 |
| M | 음향 전환 |

도판 보기나 다른 탭으로 전환하는 동안 시계를 멈춘다. 동작 줄이기가 켜진 환경에서는 정지 상태로 시작한다. 브라우저의 오디오 활성화에는 첫 클릭이 필요하다.

## 연출과 시간

| 요소 | 주기(초) |
| --- | ---: |
| 바이올린과 활 76회 | 72 |
| 몸과 고개 | 8, 9 |
| 굴뚝 두 곳 | 7, 10 |
| 세 아이 | 4, 6, 3 |
| 집 두 채 | 12, 18 |
| 창가의 이웃 | 48 |
| 하늘의 인물과 금빛 가루 | 15, 30 |
| 흰 새의 작은 뜀과 강아지를 피하는 동작 | 14, 35 |
| 바람 소리와 나무 | 16 |
| 눈발 세 겹 | 18, 20, 24 |
| 창의 불빛 | 30 |
| 강아지와 발소리 | 35 |
| 종소리 | 45 |

주기의 최소공배수는 2⁴ × 3² × 5 × 7 = 5,040초(84분)다. 연주 한 곡은 72초다. 연주가 반복되면서 마을의 표정과 소리가 달라진다.

- violin.json에 악보, 산책 시각, 분리할 영역과 각 주기를 기록한다. score.mjs가 공통 주기를 계산한다. scene.mjs가 도판을 한 번 분리하고, 어깨와 팔꿈치의 두 관절 각도를 활을 잡은 손의 위치에서 구한다. 가려졌던 배경은 주변 붓질로 추정해 채워서 팔과 모자 가장자리가 움직일 때 경계가 보일 수 있다.
- 도판은 PNG 그대로 사용한다. 일곱 음의 첫 4초씩을 무손실 gzip으로 담는다. 파일을 열면 Web Worker가 DecompressionStream과 sound.mjs를 이용해 선율과 반주, 바람, 종과 발소리를 합성한다. player.js는 네 PCM 트랙을 각자 반복하고 AudioContext 시각으로 화면을 갱신한다. 음향을 켜기 전에는 브라우저의 단조 시계를 사용한다.
- 사용한 단음은 [Versilian Studios VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) 의 [Solo Violin / Arco Vib](https://github.com/sgossner/VSCO-2-CE/tree/master/Strings/Solo%20Violin/Arco%20Vib) 녹음이다. CC0 조건은 악기 샘플에 해당한다. [작품 자료](https://www.marcchagall.com/en/discovery/materials/pigment/fiddler-1913)와 도판 출처는 tools/data/private/chagall/sources.json에서 관리한다.

## 재생성 및 검사

Node.js 22 이상에서 저장소 루트를 기준으로 실행한다. build/living에 LLVln_ArcoVib_음명_p.wav 형식의 A3, C4, E4, G4, A4, C5, E5 녹음을 둔다. Windows 기본 도판 경로는 %LOCALAPPDATA% 아래 RiverGallery/Chagall/violin.png다. 마스크는 이 도판의 좌표에 맞춰져 있어 해시가 다르면 빌드를 중단한다.

```sh
node tools/living/build.mjs
npm test
npm run test:browser -- living build/living/Violin.html
```

빌드 인수로 도판 경로, WAV 폴더, 출력 HTML 경로를 순서대로 지정할 수 있다. 브라우저 검사는 기존 프로젝트의 Playwright와 Chromium을 사용한다. 네 채널과 실제 출력 신호, 정지와 재개, 원작과 전체 화면 전환, 0초와 5,040초의 픽셀 일치를 검사한다. 브라우저 캡처는 build/screenshots/living에 기록된다.

## 장면 편집

‘장면 편집’에서 18개 효과를 하나씩 켜거나 끈다. ‘집의 움직임’을 꺼도 두 굴뚝의 연기와 처마에서 떨어지는 눈은 유지된다. 강아지를 끄면 발소리와 발자국, 발밑 눈가루가 멈추고 흰 새는 강아지를 피하는 동작만 생략한다. ‘기본 연출로 복원’으로 초기 상태로 돌아간다. 브라우저가 로컬 저장을 허용하면 같은 파일을 다시 열 때 선택이 유지된다. 저장을 차단한 경우 현재 창에서만 적용된다.

개발자는 tools/data/animations/violin.json의 effects에서 한 줄씩 관리한다. enabled를 false로 두면 처음 열 때 꺼져 있고, 항목을 제거하면 스위치와 동작이 빠진다. 부모를 없앨 때는 parent로 그 항목을 참조하는 자식도 함께 제거한다. 이미 저장한 선택은 기본 설정에 우선한다. 스위치는 연출을 제어하며 HTML에 포함된 소스까지 지우지는 않는다.

## Unity용 자료와 개인용 Windows 빌드

빌드 인수 세 개 뒤에 --unity를 붙이면 build/living/unity에 공용 설정과 네 PCM WAV를 만든다. 이어 브라우저 검사에도 --unity를 붙이면 배경과 투명 레이어 16개를 layers에 내보낸다. 두 명령 모두 같은 빌드의 HTML을 사용한다.

```sh
node tools/living/build.mjs "<개인 도판 경로>" build/living build/living/Violin.html --unity
npm run test:browser -- living build/living/Violin.html --unity
```

- violin.json의 shapes[].id와 투명 PNG 파일명이 일치한다. bounds는 왼쪽 위 기준의 x, y, 폭, 높이다. 각 값에 coordinateScale을 곱해 도판 픽셀로 바꾼다. back.png 위에 조각을 올리고 crop을 적용한다.
- notes의 time과 duration, runs의 start와 step, chimes의 time은 초 단위다. violin.wav, bell.wav, wind.wav, dog.wav를 같은 시각에 시작하고 개별 반복한다. 재생 시각을 기준으로 움직임을 계산한다.
- native.mjs가 초당 24번 관절의 위치와 회전을 추출해 motion.json으로 기록한다. 이웃과 강아지의 작은 동작은 별도 스프라이트로 저장한다. Windows 빌드가 이 폴더를 Exhibition/Living에 복사한다. LivingPainting.cs가 AudioSettings.dspTime을 기준으로 관절을 보간하고 그림을 그린다.
- 내보낸 자료는 개발용 중간 산출물이다. 개인용 Windows 설치본 옆에만 둔다. 공개 저장소와 배포 경로에 도판과 레이어를 포함하지 않는다.

## WebGL 확대 화면

첫 작품의 확대 화면에서 ‘움직이는 그림’을 누르면 waltz.html을 지연 로드한다. 공개 기본값은 AI 습작 〈마을 위의 선율〉이다. 작품 구도에 맞춰 14개 효과를 제공한다. 사용자가 내 도판 열기에서 Violin.html 또는 violin.png를 선택하면 브라우저가 이미지의 SHA-256을 확인하고 18개 효과가 있는 개인용 구도로 전환한다. 선택한 HTML의 코드는 실행하지 않는다. 파일 내용은 서버에 전송하거나 로컬 저장소에 보관하지 않는다. 창을 닫으면 재생도 끝난다.

공개 빌드는 tools/living/bank의 CC0 음원과 public/data/artworks/chagall-studies/images/violin.png를 사용한다. npm run build:release 후 npm run test:browser -- unity local로 검사한다. 공개 저장소에 개인 도판, Windows/Exhibition, 개인용 HTML, 테스트 캡처를 커밋하지 않는다.
