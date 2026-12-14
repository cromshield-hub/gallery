# 강 위의 미술관 · 시제품 운영 안내

## 관람과 편집

프로젝트 폴더에서 처음 설치할 때 `npm ci`를 실행합니다. `npm start`를 실행하고 같은 기기의 [전시실](http://127.0.0.1:5173/)로 들어가세요. 배포용 파일은 `npm run build`로 만든 `dist`에 있습니다. 헤드셋에서는 이 폴더를 HTTPS로 제공하는 주소와 몰입형 WebXR을 지원하는 브라우저가 필요합니다.

- **전시 홀**에서 조이스틱을 밀거나 W A S D 키로 걷습니다. 화면을 드래그하면 시선이 바뀝니다. 바닥이나 그림을 누르면 걸어서 이동하고, 이동 중 화면을 다시 누르면 걸음을 멈춥니다. 작품 앞에서 그림을 다시 누르면 확대합니다. 작품 목록에서 선택하면 즉시 이동합니다.
- **헤드셋**의 왼쪽 스틱으로 걷고 오른쪽 스틱으로 30도씩 회전합니다. 컨트롤러로 바닥이나 작품을 가리켜 선택하면 즉시 이동합니다.
- **도슨트**는 그림 가까이에서 작품을 바라볼 때 나타납니다. ‘짧은 해설’과 ‘긴 이야기’ 중 하나를 고르고 재생합니다. 음성 합성을 지원하지 않는 기기에서는 문장별 자막을 읽을 수 있습니다. 질문에서 돌아오면 듣던 문장부터 재개합니다. 다른 작품으로 이동하면 해설이 끝납니다.
- **[편집실](http://127.0.0.1:5173/?edit)** 에서 작품을 선택합니다. 순서를 바꾸거나 다른 벽에 설치하고 전시실의 벽 색상, 작품명, 해설을 수정합니다. ‘초안 저장 후 관람’을 눌러 결과를 확인합니다. 새 초안은 같은 주소와 브라우저에 저장된 시사본 한 개를 교체합니다. 기본 전시로 돌아가려면 편집실에서 ‘기본 전시 관람’을 누릅니다.

## 다른 전시로 확장하기

1. `public/rooms.json`의 구역을 복사해 고유한 `id`, 구역 이름 `name`, 벽 색상 `paint`를 지정합니다. 구역마다 전시 홀의 길이가 약 18.3m씩 늘어납니다.
2. 새 이미지 파일을 `public/art/`에 넣고 `public/collection.json`에 작품 카드를 추가합니다. 단일 이미지에는 `panel`을 생략합니다. 세 폭 그림을 쓸 때는 왼쪽부터 0, 1, 2로 지정합니다. `guide`는 짧은 해설, `story`는 긴 이야기, `answer`는 질문의 답입니다. 배열 하나에 문장별로 저장합니다. `source`에는 자료의 HTTPS 주소를 넣습니다.
3. `public/gallery.json`의 전시명과 소개를 바꾸고 `tour`에 작품을 관람할 순서대로 놓습니다. 예를 들어 `{"room":"cities","wall":"back","work":"window"}`는 두 도시 구역의 가벽 뒷면에 〈노을을 담은 창〉을 겁니다. 왼쪽 벽은 `front`, 오른쪽 벽은 `right`입니다. 한 벽에 한 점씩 설치합니다.
4. `npm test`로 방 추가와 재배치, 작품 전환 시 해설 취소를 검증합니다. 실제 편성은 전시실을 열 때 읽어 설치 위치 충돌과 누락된 참조를 검사합니다.

전시 데이터는 JSON으로 관리합니다. `src/gallery.js`에서 편성표를 해석하고 관람 상태와 명령을 관리합니다. 2D 화면과 VR 조작부는 이 상태를 함께 구독합니다. 홀 배치와 보행 경로는 `hall.js`, 공간 생성은 `room.js`, 카메라와 입력은 `viewer.js`, 헤드셋 조작은 `xr.js`, 음성 합성은 `voice.js`가 담당합니다. Unity로 옮길 때는 이 데이터를 읽는 C# 모델과 장면·입력 어댑터가 필요합니다.

## 전시 홀과 해설의 근거

퐁피두센터 한화가 공개한 1전시실 면적 약 1,400㎡와 층고 7m, 층별 안내도의 외곽 비례를 기준으로 폭 25.5m, 길이 55m로 모델링했습니다. 설계사 사진에서 확인한 격자 천장, 곡면 가벽, 기둥, 벤치를 반영했습니다. 가벽과 작품의 위치는 이 습작전의 동선에 맞춰 정했습니다. [미술관 안내](https://www.centrepompidou-hanwha.kr/visit/museum-info) · [설계사 전경](https://www.wilmotte.com/en/projects/centre-pompidou-x-hanwha-seoul/)

- 고향의 음악 교육과 벨라의 회고록은 샤갈의 연보에서 확인할 수 있습니다. [샤갈 연보](https://www.marcchagall.com/en/biography)
- 두 사람의 결혼과 고향에 대한 이야기는 원작 속 상징과 가족의 연대기를 함께 참고했습니다. [에펠탑의 신랑 신부](https://www.centrepompidou.fr/fr/ressources/media/7ecTB0S) · [포도주 잔을 든 이중 초상화](https://www.marcchagall.com/en/discovery/themes/self-portrait/double-portrait-glass-wine-1918)
- 서커스 연작, 작업실 창가의 자화상과 오페라 극장 천장화의 제작 과정은 샤갈 작품별 자료를 참고했습니다. [볼라르 서커스](https://www.marcchagall.com/fr/decouverte/themes/cirque/cirque-vollard-le-clown-au-cheval-blanc-1927) · [손가락이 일곱 개인 자화상](https://www.marcchagall.com/en/discovery/themes/self-portrait/self-portrait-seven-fingers-1913) · [오페라 극장 천장화](https://www.marcchagall.com/fr/decouverte/themes/musique/plafond-de-lopera-de-paris-1964)

## 시연 자료

도슨트가 언급하는 샤갈 작품의 배경은 [퐁피두센터 한화 전시 소개](https://www.centrepompidou-hanwha.kr/exhibition/detail?seq=174)를 참고했습니다. 전시 이미지는 내장 이미지 생성 도구로 제작한 독립 습작과 가상의 한강 풍경입니다.

### [dream.png](../../public/art/dream.png)

> Create ONE original panoramic painted triptych texture for a virtual museum, a landscape 3:1 aspect ratio, ideally 3072 x 1024. Precisely THREE EQUAL WIDTH painted panels edge to edge with hard joins at 1/3 and 2/3, no gaps, borders or divider lines. Three distinct independent art compositions with all major subjects fully inside their respective third. This is the flat fine art image itself, paint covering the entire image area to all edges. A lyrical modernist dream of cities and lovers. Rich gouache and weathered oils on canvas, confident loose broken contours, layered translucency, broad angular expressive brushmarks, early 20th century modernist visual poetry, tactile luminous rich pigment. LEFT THIRD: crimson orange sun, an enormous inclined face of a woman with black hair and below a tiny violinist in a verdant teal village of peaked cottages. CENTER THIRD: two lovers in profile, cream and scarlet, suspended cheek to cheek above Paris rooftops with the Eiffel Tower and a little village in the sky, in a dazzling deep ultramarine and cerulean night with a little golden moon. RIGHT THIRD: vivid cobalt blue circus night, beautifully drawn white horse leaping through a bright vermilion red hoop, tiny acrobat and stars. Original new compositions, no replicas of existing works. No text, signatures, logos or frames.

### [echo.png](../../public/art/echo.png)

> Create ONE original panoramic painted triptych texture for a virtual museum, a landscape 3:1 aspect ratio, ideally 3072 x 1024. Precisely THREE EQUAL WIDTH painted panels edge to edge with hard joins at 1/3 and 2/3, no gaps, borders or divider lines. Three distinct independent art compositions with all major subjects fully inside their respective third. This is the flat fine art image itself, paint covering the entire image area to all edges. A lyrical modernist dream of cities and lovers. Rich gouache and weathered oils on canvas, confident loose broken contours, layered translucency, broad angular expressive brushmarks, early 20th century modernist visual poetry, tactile luminous rich pigment. LEFT THIRD: pale yellow and emerald fields dotted with tiny houses embracing a very large ochre golden cello and a red bird. CENTER THIRD: wide open cobalt shutters of a window with a little green vase of large poppies overlooking a luminous pink sunset on a river between two distinct cities. RIGHT THIRD: teal black night sky, billowing gold drapes and a single enormous luminous white dove in midflight above a midnight blue big top. Original new compositions, no replicas of existing works. No text, signatures, logos or frames.

### [river.png](../../public/art/river.png)

> Ultra realistic panoramic architectural backdrop photograph of Seoul seen across the Han river from an elevated riverside vantage point at late golden hour in spring. Calm glowing pale blue water with ripples, sunset light on textured water, a long low concrete bridge receding across the middle, layers of hazy delicate blue mountains and soft clusters of distant modern city towers in muted grey blues, warm light coming from the left, clear hazy warm ivory pale sky with delicate peach cloud streaks. Horizon exactly in middle. Full bleed landscape panorama 3:1. For use as a background texture. Only the landscape, no foreground, no frames or windows or walls, no text.
