# 눈이 내리면, 그림이 깨어난다

2026 크리스마스 특별전 · When Snow Falls, Paintings Come Alive

## 관람 방법

[웹 갤러리](https://cromshield-hub.github.io/gallery/) 또는 패키지의 `scripts\win\Open-Gallery.cmd`를 열면 크리스마스 특별전으로 입장한다. 전시 선택에서 다른 전시로 이동한다. 소스에서는 `npm start -- --exhibition=christmas`로 배치를 확인한다. 음악과 특별 연출은 `npm run build:release` 후 `npm run preview`로 확인한다. 전시 주소의 쿼리는 `?gallery=christmas`다. 로컬 서버가 필요하며, 도판과 소리는 모두 패키지에 있다.

입구 한가운데의 라디오를 클릭하면 [옥상 위의 크리스마스](https://cromshield-hub.github.io/gallery/radio/)가 열린다. **전시실로**를 누르면 재생을 끝내고 그 자리에 돌아온다.

홀과 종이 극장에서는 WASD로 걷고 양쪽 Shift 중 하나를 누른 채 이동하면 1.8배 속도로 달린다. Q·E·Z·C는 대각선 이동이다. 마우스 오른쪽 버튼을 누른 채 시선을 돌리거나, 양쪽 버튼을 함께 눌러 앞으로 걷는다. F로 마우스를 고정하고 Esc로 해제한다. 고정 상태에서는 화면 중앙을 기준으로 클릭한다.

입구 라디오 왼쪽 정면에는 〈크리스마스이브〉가 있다. [그림 속으로 바로 들어가기](https://cromshield-hub.github.io/gallery/eve.html)로 인물에게 다가가 인사를 받을 수 있다. 그림 앞으로 걸어가거나 작품 목록의 첫 항목을 고른다. 확대하면 음악과 움직임이 시작된다. 운영체제에서 동작 줄이기를 선택했다면 재생 버튼을 누른다. **원작 보기**와 **일시정지**는 경과 시간을 보존한다. 브라우저 탭을 숨겨도 시계가 멈춘다.

**효과와 소리**에서 움직임을 선택하고 음악, 환경음, 동작 소리, 도슨트 음량을 따로 바꾼다. 크리스마스 카드의 금빛 마법은 처음에 꺼져 있다. 도슨트가 말할 때 음악은 약 12 dB 낮아진다. 한국어 음성이 없으면 자막으로 읽을 수 있다. 확대 화면 위쪽의 작품명을 누르면 원출처가 열린다.

## 작품과 시간

| 공간 | 작품 | 배포 도판 픽셀 | 음악 길이 | 전체 주기 |
|---|---|---:|---:|---:|
| 크리스마스이브 | [크리스마스이브](https://commons.wikimedia.org/wiki/File:Julaftonen_av_Carl_Larsson_1904.jpg) | 4000 × 2746 | 96초 | 168분 |
| | [유쾌한 산타클로스](https://commons.wikimedia.org/wiki/File:Merry_Old_Santa_Claus,_by_Thomas_Nast,_1881.jpg) | 1064 × 1512 | 80초 | 84분 |
| 마을의 축제 | [얼음 위의 풍경](https://www.nga.gov/artworks/50721-scene-ice) | 3000 × 1523 | 210초 | 84분 |
| | [크리스마스 카드](https://commons.wikimedia.org/wiki/File:Julemotiv_tegnet_av_Jenny_Nystr%C3%B8m_%2824207693358%29_-_Original.jpg) | 1920 × 2797 | 120초 | 14분 |
| 겨울이 찾아오다 | [까치](https://commons.wikimedia.org/wiki/File:Claude_Monet_-_The_Magpie_-_Google_Art_Project.jpg) | 3840 × 2604 | 120초 | 84분 |
| | [간바라의 눈 내리는 저녁](https://www.metmuseum.org/art/collection/search/36937) | 3698 × 2512 | 144초 | 84분 |
| 빛이 머무는 밤 | [즐거운 크리스마스](https://commons.wikimedia.org/wiki/File:Viggo_Johansen_-_Glade_jul_-_1891.jpg) | 3840 × 3092 | 168초 | 42분 |
| | [목자들의 경배](https://www.nga.gov/artworks/46185-adoration-shepherds) | 3000 × 2082 | 180초 | 84분 |

[작품 목록](../../public/data/artworks/christmas/collection.json)에 도판 주소, 권리 표시와 출처를 기록했다. 저작권 표시는 각 Commons 파일과 [메트로폴리탄 미술관](https://www.metmuseum.org/hubs/open-access), [미국 국립미술관](https://www.nga.gov/artworks/free-images-and-open-access)의 공개 자료를 따른다. 원본 파일 해상도는 sourcePixels, 배포 도판은 detailPixels다. 히로시게의 치수는 그림 영역 기준이다. 카드와 내스트 삽화, 라르손 수채화는 선택한 자료의 실측 치수를 확인하지 못했다. 이 세 점의 widthCm과 heightCm은 설치용이며 displayOnly로 표시하고 실물 크기 비교에서 제외한다.

## 〈얼음 위의 풍경〉 감상

[공유용 감상 페이지](https://cromshield-hub.github.io/gallery/skating.html) 또는 패키지의 `/skating.html`에서 〈Deck the Halls〉와 스케이트 장면을 함께 감상할 수 있다. ‘음악과 함께 보기’를 누르면 시작한다. ‘그림 전체’로 전경과 원경을 함께 본다. 음악만 들으려면 `/carol.html`을 연다. 음악은 [전통 선율](https://dedilhadovivo.com/en/recorder/deck-the-halls/)을 바탕으로 128 BPM, 64박씩 7구간으로 새로 편곡한 기악곡이다. 한 구간은 30초이고 전체는 3분 30초다.

- 오른쪽의 두 인물을 원화의 복색과 자세에 맞춰 3D로 재구성했다. [동작 계산](../../tools/christmas/skating/pose.mjs)에서 손과 발의 위치를 정하고, 팔꿈치와 무릎을 역운동학으로 푼다. 모션 캡처 자료는 쓰지 않았다. 손을 잡고 두 번 돌아오는 30초 동안 16번의 양발 활주를 한다.
- [의상과 인체](../../tools/christmas/skating/costume.mjs), [투영과 가림](../../tools/christmas/skating/render.mjs)은 제작 단계에서 계산한다. 30fps의 900프레임과 원경 스케이터용 두 동작 120프레임을 투명 PNG에 담았다. 원경에는 서로 다른 속도의 스케이터 아홉 명을 배치했다. [강아지](../../tools/christmas/skating/dog.mjs)는 450프레임, 바구니와 밧줄을 든 두 사람은 360프레임으로 움직인다. 별도 감상 페이지에는 그림 전체, 얼음길, 짐꾼들, 남매와 썰매, 강아지의 다섯 가지 시점이 있다. ‘남매’는 이 전시의 연출 명칭이다.
- [박자에 따른 표정과 몸짓](../../src/logic/iceRhythm.js)은 가까운 사람과 멀리 겹친 무리 등 109개 영역을 구분한다. 각 영역의 범위는 기준 도판의 머리 중심과 반경으로 정한다. 2박과 4박, 고개와 어깨의 시간차, 프레이즈에 따른 강약을 사용한다. 작은 원경 무리는 실루엣 단위로 반응한다. 배경과 발을 고정하고 이미 이동 중인 스케이터의 동작을 보존한다. 말과 썰매는 제자리에 머물며 말의 호흡과 귀, 고개, 꼬리만 조금씩 움직인다.
- 전시장에서는 ‘손잡고 활주’와 ‘먼 스케이터’를 따로 켜고 끌 수 있다. 작품 확대 시에만 재생용 이미지가 로드된다. PNG가 압축 해제될 때 RGBA 4바이트 기준으로 약 190 MiB의 추가 메모리가 필요하다.
- Playwright와 Chromium이 설치된 환경에서 `npm run render:skating`으로 배경과 동작을 다시 만들고 `npm run render:christmas -- deck`으로 음악을 만든다. 생성된 자료가 패키지에 포함되어 있으므로 감상할 때 이 과정은 필요 없다. `npm run build:release` 후 `node tools/christmas/skating/preview.mjs ../Skating.html`로 서버 없이 열 수 있는 단독 감상 파일도 만든다.

## 편집과 재생

- [전시 순서](../../public/data/galleries/christmas.json), [공간](../../public/data/spaces/christmas.json), [원고](../../public/data/docents/ko/christmas.json)를 작품 ID로 연결한다. 편집실의 일반 전시 파일 내보내기에는 전용 동작과 음원이 포함되지 않는다.
- motion의 animation, music, sounds로 장면 파일과 악보, 소리 목록을 찾는다. 홀에서는 축소 도판만 사용한다. 확대 화면에서 선택한 한 점의 상세 도판, 연출, 음원을 읽는다. 웹은 Unity WebGL 또는 Three.js 홀 위에 Canvas와 Web Audio로 재생한다.
- [시간 계산](../../src/logic/transport.js)은 바이올린과 공유한다. 작품 기준 좌표는 scene.json의 width와 height를 따른다. [장면 함수](../../src/logic/winterScenes.js)와 [음향 시간표](../../src/logic/living.js)는 같은 시각을 사용한다. 장면의 반복 시간을 변경할 때는 효과의 periods와 해당 함수를 함께 수정한다. 새 도판의 여백이나 구도가 바뀌면 좌표와 마스크도 다시 맞춘다.
- [악보](../../tools/christmas/score.mjs)는 전시를 위해 선율을 발췌해 편곡하거나 작곡했다. 악기, 무가사 합창, 웃음과 환경음은 모두 합성했다. 생성된 Ogg Vorbis가 포함되어 있다. 음원을 변경한 경우 Node.js와 Python 3, libsndfile이 있는 환경에서 `npm run render:christmas`로 다시 만든다.
- 소스에서 Windows 네이티브판을 사용할 때는 이 버전의 `scripts\win\Build-Windows.cmd`로 한 번 빌드한 다음 `scripts\win\Open-Exhibition.cmd "--exhibition=christmas"`를 실행한다. 기존 개인 전시와 별도 경로를 사용한다. `npm run prepare:christmas`는 검사용 데이터를 build/christmas에 생성한다. 전용 Windows 플레이어는 초당 15회 추출한 효과별 동작을 읽고 광원과 입자는 실시간 계산한다. 큰 이동은 셰이더로 작게 표현하므로 웹의 윤곽 마스크와 시각적 차이가 있다.

## 검증

`npm test`로 연결, 이동 경로, 음원 길이, 전체 주기, 개별 효과, Windows 트랙 형식을 검사한다. Playwright와 Chromium이 있는 환경에서 다음과 같이 확인한다.

```sh
npm run build:release
npm run test:browser -- christmas-sources
npm run test:browser -- skating
npm run test:browser -- skating-release https://cromshield-hub.github.io/gallery/skating.html
npm run test:browser -- christmas
npm run test:browser -- unity local
npm run test:browser -- rousseau
```

마지막 검사는 로컬에 루소 도판이 없을 때 온라인 원출처를 사용한다. 원작과 특별 연출 비교 화면은 build/screenshots/plates, 전시 조작 화면은 build/screenshots/christmas에 저장한다. 움직이는 인물의 뒷배경은 주변 도판을 사용해 복원하므로 확대 시 경계가 보일 수 있다.

전시용 축소 도판 약 1.34 MB, 상세 도판 17.78 MB, 음악과 효과음 9.05 MB, 스케이트 연출 약 5.78 MB다. 장면 설정과 원고 등을 합친 새 전시 데이터는 약 33.98 MB다. 3D 홀과 공통 실행 코드는 제외했다.

Linux의 소프트웨어 렌더링 Chromium에서 기존 Unity WebGL 빌드로 작품별 1.6초씩 표본을 수집했다. 그림은 초당 18~30프레임, 표본 중 가장 긴 프레임 간격은 64 ms였다. JavaScript 힙은 26~103 MiB로 측정됐다. 〈얼음 위의 풍경〉은 초당 22프레임, JavaScript 힙 52 MiB, 최대 간격 54 ms로 측정했다. 이 수치에는 GPU, WebAssembly, 오디오 버퍼 등 전체 메모리가 포함되지 않는다. Windows 실행 파일의 빌드와 성능은 이 환경에서 검증하지 못했다.

## 〈크리스마스이브〉 종이 극장

Unity WebGL 전시의 작품 목록에서 첫 번째 그림을 골라 확대하고 **종이 극장 3D**를 누른다. 브라우저에서 `/eve.html`을 바로 열어도 된다. 식탁 앞에 선 시점은 1.54 m, 앉은 시점은 1.14 m를 기준으로 잡았다. **모형 전체**로 배치를 살피고 **원화**로 칼 라르손의 그림과 비교할 수 있다. 서서 보기와 앉아서 보기에서 그림을 클릭하면 마우스 방향으로 둘러볼 수 있다. 휠로 확대하고 Esc로 커서를 해제한다. 마우스 고정이 지원되지 않으면 드래그로 시선을 돌린다. WASD로 전후좌우, Q·E로 왼쪽 앞과 오른쪽 앞, Z·C로 왼쪽 뒤와 오른쪽 뒤로 걷는다. 대각선도 직진과 같은 속도다. 터치 화면에서는 왼쪽 아래 스틱으로 걷고 화면을 끌어 시선을 돌린다. **서서 보기**를 다시 고르면 출발점으로 돌아간다. **정면 보기**를 켜면 11명과 고양이, 식탁 위 소품을 합쳐 31개 종이 모형이 각자 발밑을 중심으로 관람자를 향해 돌아선다. 버튼을 끄면 고정된 종이 모형의 측면과 뒷면을 볼 수 있다.

첫 입장 때는 원화가 표시된 뒤 약 3초가 지나면 0.8초 동안 서서 보는 장면으로 전환되며 **The First Noel**이 시작된다. **원화 더 보기**로 자동 전환을 멈추거나 **바로 입장**으로 건너뛸 수 있다. 이후 **원화**를 고르면 직접 시점을 바꿀 때까지 그대로 유지된다. 브라우저가 음악 자동 재생을 막으면 화면을 클릭하거나 이동 키를 누른다.

처음 위치에서 W로 반 걸음 다가가 보자. 빈 의자에서 3.3 m 이내로 접근하면 고양이가 고개를 들고 옆으로 비켜난다. 빈 의자도 살짝 빠져나온다. 약 5.6초 안에 모두 제자리로 돌아온다. 이때까지 다른 접근은 무시한다. 3.6 m 이상 물러났다가 다시 접근하거나, 복귀 후 15초가 지난 다음 35 cm 이상 새로 다가가면 다시 반응한다. 가만히 서 있는 동안에는 반복하지 않는다.

**우리 게임 하나 할래?**를 누르면 네 아이와 돌아가며 세 글자 끝말잇기인 쿵쿵따를 한다. 마우스로 둘러보는 중에는 Esc로 커서를 먼저 해제한다. 끝 글자에 붙일 두 글자를 패에서 고르거나 직접 세 글자를 입력한다. 내가 한 번 답하면 아이 네 명이 각자 한 단어씩 잇고 다시 내 차례가 된다. 다섯 번 맞히거나 아이들이 더 이을 수 없으면 이긴다. 게임 전용 낱말장에 없는 말을 세 번 내면 판이 끝난다. 힌트는 두 번째 글자를 알려 준다. × 또는 Esc로 원래 위치에서 감상을 이어 간다.

**세계의 성탄 인사**를 누르면 그림 아래에서 흐르는 18개 언어의 인사 자막을 멈추거나 다시 재생할 수 있다. 각 언어에서 쓰는 전통적인 성탄 인사를 모았다. 방문자의 개인 메시지나 실시간 게시물은 사용하지 않는다. 운영체제에서 동작 줄이기를 선택하면 멈춘 상태로 시작한다.

**사람들과 인사하기** — 처음 위치에서 W를 눌러 식탁 왼쪽의 빨간 옷 소녀에게 걸어가 보자. 인물이 정면을 보는 별도 도판으로 전환된다. 말풍선은 약 4초 동안 보이고, 가까이에 있는 동안은 계속 눈을 맞춘다. 멀어지면 원래 포즈로 돌아간다. 종이의 방향은 기존 **정면 보기** 설정을 그대로 따른다. 정면 도판은 기존 종이 모형의 복장과 인상을 바탕으로 새로 그렸다.

입구의 앞치마 소녀와 안락의자 남자는 각자 인사한다. 식탁 왼쪽의 두 사람, 창가의 두 사람, 난롯가의 세 사람, 빵을 든 소녀와 파란 옷 소녀는 각각 한 무리로 반응한다. 가장 가까운 사람이 먼저 돌아보고 다른 사람은 약 0.24초 뒤 따라본다. 보이는 인물의 거리와 화면 중심에서의 위치를 고려해 말풍선은 한 번에 하나만 표시한다. 고양이는 별도로 인사한다. 기본 접근 거리는 1.85 m이며 식탁 왼쪽과 고양이는 가구 배치를 고려해 2.25 m로 정했다. 접근 기준에서 0.5 m 이상 더 멀어져 무리를 벗어나거나, 말풍선이 사라진 뒤 15초가 지나 35 cm 이상 새로 다가오면 다시 인사할 수 있다.

**움직임**으로 눈과 불꽃, 고양이와 의자 등의 움직임을 멈추거나 다시 시작할 수 있다. 운영체제에서 동작 줄이기를 선택했다면 처음에는 멈춰 있다. 두 벽의 창틀 바깥에 수채화로 새로 구성한 겨울 마을과 눈송이가 있다. 난로에는 겹쳐 세운 아홉 개의 종이 불꽃이 각각 다른 높이와 속도로 흔들린다. 불꽃의 높이와 기울기에 따라 난로 가까운 벽, 바닥, 식탁에 비치는 빛이 조금씩 바뀐다. 인물과 소품의 인쇄면은 밝기 변화를 줄였고, 촛대에 접근할수록 빛 번짐도 약해진다. 눈과 불꽃을 멈추면 조명도 고정된다. 원화 감상 중에는 3D 장면의 그리기를 멈춘다.

원화는 [칼 라르손의 Julaftonen](https://commons.wikimedia.org/wiki/File:Julaftonen_av_Carl_Larsson_1904.jpg)이다. 가려진 실내와 의상, 소품을 원화에 맞춰 이미지 생성으로 재구성했다. 인물 11명과 소품은 투명 도판의 윤곽을 따서 두께를 준 종이 모형이다. 앞줄 잔 7개는 원화의 각 잔을 표면에 입혔다. 벽, 바닥, 식탁과 의자는 3D 공간에 배치했다. 위치와 높이는 감상을 위한 추정치다.

**The First Noel**은 [전통 캐럴 선율](https://hymnary.org/tune/the_first_nowell)을 4박자, 분당 110박으로 재편곡한 약 131초 길이의 연주곡이다. 전자피아노, 신스, 베이스, 벨과 타악기를 직접 합성했다. 기존 음반이나 실연 샘플을 사용하지 않았다. 전시의 원래 음악은 극장에 들어갈 때 멈추고 나올 때 이전 재생 상태로 돌아간다.

무대와 음원은 약 19.6 MB이며 종이 극장을 열 때 별도로 불러온다. 브라우저에서 Three.js로 표시하며 Windows 네이티브 플레이어에는 포함되지 않는다. `npm run build:release`로 웹 전시를 만든 뒤 `node tools/christmas/eve/build.mjs ../Christmas-Eve.html`로 오프라인 단일 파일을 만들 수 있다. 음원 재생성에는 `node tools/christmas/eve/noel.mjs`와 Python 3 및 libsndfile이 필요하다.

## 다음 연출 검토

원작을 잠시 감상한 뒤 움직임으로 전환하는 방안을 검토한다. 현재는 일반 작품을 확대하면 바로 재생된다. 〈크리스마스이브〉 종이 극장에는 원화를 먼저 보여 주는 전환이 적용되어 있다.
