# 강 위의 미술관 · 시제품 운영 안내

## 관람과 편집

프로젝트 폴더에서 처음 설치할 때 `npm ci`를 실행합니다. `npm start`를 실행하고 같은 기기의 [전시실](http://127.0.0.1:5173/)로 들어가세요. 배포용 파일은 `npm run build`로 만든 `dist`에 있습니다. 헤드셋에서는 이 폴더를 HTTPS로 제공하는 주소와 몰입형 WebXR을 지원하는 브라우저가 필요합니다.

- **전시실**에서 드래그하면 창밖과 다른 벽을 볼 수 있습니다. 현재 그림을 누르면 확대 화면이 열리고 옆 그림을 누르면 감상 위치가 바뀝니다. 화살표와 작품 목록으로도 이동할 수 있습니다.
- **도슨트**는 한국어 음성 합성과 문장 단위 자막을 사용합니다. 이어듣기는 멈춘 문장의 처음부터 시작합니다. 질문을 선택하면 답을 듣고 기본 해설로 돌아갈 수 있습니다. 한국어 음성을 쓸 수 없으면 자막으로 진행합니다.
- **[편집실](http://127.0.0.1:5173/?edit)** 에서 작품을 선택합니다. 순서를 바꾸거나 다른 벽에 설치하고 전시실의 벽 색상, 작품명, 해설을 수정합니다. ‘초안 저장 후 관람’을 눌러 결과를 확인합니다. 새 초안은 같은 주소와 브라우저에 저장된 시사본 한 개를 교체합니다. 기본 전시로 돌아가려면 편집실에서 ‘기본 전시 관람’을 누릅니다.

## 다른 전시로 확장하기

1. `public/rooms.json`에 고유한 `id`, 방 이름 `name`, 벽 색상 `paint`, 한 변의 길이 `size`가 있는 방을 추가합니다. 시제품의 공간은 한 변이 6m 이상인 정사각형이며 한쪽은 강을 바라보는 창입니다.
2. 새 이미지 파일을 `public/art/`에 넣고 `public/collection.json`에 작품 카드를 추가합니다. 단일 이미지에는 `panel`을 생략합니다. 세 폭 그림을 쓸 때는 왼쪽부터 0, 1, 2로 지정합니다. `guide`와 `answer`의 한 항목이 자막 한 문장이 됩니다.
3. `public/gallery.json`의 전시명과 소개를 바꾸고 `tour`에 작품을 관람할 순서대로 놓습니다. 예를 들어 `{"room":"cities","wall":"back","work":"window"}`는 두 도시 방의 뒤쪽 벽에 〈노을을 담은 창〉을 겁니다. 앞벽은 `front`, 오른쪽 벽은 `right`입니다. 한 벽에 한 점씩 설치합니다.
4. `npm test`로 방 추가와 재배치, 작품 전환 시 해설 취소를 검증합니다. 실제 편성은 전시실을 열 때 읽어 설치 위치 충돌과 누락된 참조를 검사합니다.

전시 데이터는 JSON으로 관리합니다. `src/gallery.js`에서 편성표를 해석하고 관람 상태와 명령을 관리합니다. 2D 화면과 VR 조작부는 이 상태를 함께 구독합니다. 공간 생성은 `room.js`, 카메라와 입력은 `viewer.js`, 헤드셋 조작은 `xr.js`, 음성 합성은 `voice.js`가 담당합니다. Unity로 옮길 때는 이 데이터를 읽는 C# 모델과 장면·입력 어댑터가 필요합니다.

## 시연 자료

도슨트가 언급하는 샤갈 작품의 배경은 [퐁피두센터 한화 전시 소개](https://www.centrepompidou-hanwha.kr/exhibition/detail?seq=174)를 참고했습니다. 전시 이미지는 내장 이미지 생성 도구로 제작한 독립 습작과 가상의 한강 풍경입니다.

### [dream.png](../../public/art/dream.png)

> Create ONE original panoramic painted triptych texture for a virtual museum, a landscape 3:1 aspect ratio, ideally 3072 x 1024. Precisely THREE EQUAL WIDTH painted panels edge to edge with hard joins at 1/3 and 2/3, no gaps, borders or divider lines. Three distinct independent art compositions with all major subjects fully inside their respective third. This is the flat fine art image itself, paint covering the entire image area to all edges. A lyrical modernist dream of cities and lovers. Rich gouache and weathered oils on canvas, confident loose broken contours, layered translucency, broad angular expressive brushmarks, early 20th century modernist visual poetry, tactile luminous rich pigment. LEFT THIRD: crimson orange sun, an enormous inclined face of a woman with black hair and below a tiny violinist in a verdant teal village of peaked cottages. CENTER THIRD: two lovers in profile, cream and scarlet, suspended cheek to cheek above Paris rooftops with the Eiffel Tower and a little village in the sky, in a dazzling deep ultramarine and cerulean night with a little golden moon. RIGHT THIRD: vivid cobalt blue circus night, beautifully drawn white horse leaping through a bright vermilion red hoop, tiny acrobat and stars. Original new compositions, no replicas of existing works. No text, signatures, logos or frames.

### [echo.png](../../public/art/echo.png)

> Create ONE original panoramic painted triptych texture for a virtual museum, a landscape 3:1 aspect ratio, ideally 3072 x 1024. Precisely THREE EQUAL WIDTH painted panels edge to edge with hard joins at 1/3 and 2/3, no gaps, borders or divider lines. Three distinct independent art compositions with all major subjects fully inside their respective third. This is the flat fine art image itself, paint covering the entire image area to all edges. A lyrical modernist dream of cities and lovers. Rich gouache and weathered oils on canvas, confident loose broken contours, layered translucency, broad angular expressive brushmarks, early 20th century modernist visual poetry, tactile luminous rich pigment. LEFT THIRD: pale yellow and emerald fields dotted with tiny houses embracing a very large ochre golden cello and a red bird. CENTER THIRD: wide open cobalt shutters of a window with a little green vase of large poppies overlooking a luminous pink sunset on a river between two distinct cities. RIGHT THIRD: teal black night sky, billowing gold drapes and a single enormous luminous white dove in midflight above a midnight blue big top. Original new compositions, no replicas of existing works. No text, signatures, logos or frames.

### [river.png](../../public/art/river.png)

> Ultra realistic panoramic architectural backdrop photograph of Seoul seen across the Han river from an elevated riverside vantage point at late golden hour in spring. Calm glowing pale blue water with ripples, sunset light on textured water, a long low concrete bridge receding across the middle, layers of hazy delicate blue mountains and soft clusters of distant modern city towers in muted grey blues, warm light coming from the left, clear hazy warm ivory pale sky with delicate peach cloud streaks. Horizon exactly in middle. Full bleed landscape panorama 3:1. For use as a background texture. Only the landscape, no foreground, no frames or windows or walls, no text.
