# 강 위의 미술관 · 시제품 운영 안내

## 관람과 편집

프로젝트 폴더에서 처음 설치할 때 `npm ci`를 실행합니다. `npm start`를 실행하고 같은 기기의 [전시실](http://127.0.0.1:5173/)로 들어가세요. `npm run build`는 Three.js 미리보기를, `npm run build:release`는 공개용 Unity 전시를 `dist/`에 만듭니다. 두 빌드는 같은 폴더를 덮어씁니다. 마지막 빌드는 `npm run preview`로 엽니다.

- **전시 홀**에서 조이스틱을 밀거나 W A S D 키로 걷습니다. 화면을 드래그하면 시선이 바뀝니다. 바닥이나 그림을 누르면 걸어서 이동하고, 이동 중 화면을 다시 누르면 걸음을 멈춥니다. 작품 앞에서 그림을 다시 누르면 확대합니다. 작품 목록에서 선택하면 즉시 이동합니다.
- **도슨트**는 그림 가까이에서 작품을 바라볼 때 나타납니다. ‘짧은 해설’과 ‘긴 이야기’ 중 하나를 고르고 재생합니다. 음성 합성을 지원하지 않는 기기에서는 문장별 자막을 읽을 수 있습니다. 질문에서 돌아오면 듣던 문장부터 재개합니다. 다른 작품으로 이동하면 해설이 끝납니다.
- **[편집실](http://127.0.0.1:5173/?edit)** 에서 작품을 선택합니다. 순서를 바꾸거나 다른 벽에 설치하고 전시실의 벽 색상, 작품명, 크기, 해설을 수정합니다. ‘초안 저장 후 관람’을 눌러 결과를 확인합니다. 새 초안은 같은 주소와 브라우저에 저장된 해당 전시의 시사본 한 개를 교체합니다. 기본 전시로 돌아가려면 편집실에서 ‘기본 전시 관람’을 누릅니다.

## 다른 전시로 확장하기

1. `public/data/spaces/chagall.json`의 구역을 복사해 고유한 `id`, 구역 이름 `name`, 벽 색상 `paint`를 지정합니다. 구역마다 전시 홀의 길이가 약 18.3m씩 늘어납니다.
2. 새 이미지 파일을 `public/data/artworks/chagall-studies/images/`에 넣고 `public/data/artworks/chagall-studies/collection.json`에 작품 카드를 추가합니다. 그림 한 점당 파일 하나를 사용합니다. `widthCm`, `heightCm`는 액자를 제외한 가로, 세로입니다. 현재 가벽의 편집 범위는 1~300cm입니다. `matCm`는 매트의 한쪽 폭입니다. `reference`, `date`, `sizeSource`에 크기를 참고한 원작명, 연도와 근거 링크를 넣습니다. `public/data/docents/ko/chagall-studies.json`에서 같은 작품 ID로 원고를 작성합니다. `guide`는 짧은 해설, `story`는 긴 이야기, `answer`는 질문의 답입니다. 배열 하나에 문장별로 저장합니다. `source`에는 자료의 HTTPS 주소를 넣습니다.
3. `public/data/galleries/chagall.json`의 전시명과 소개를 바꾸고 `tour`에 작품을 관람할 순서대로 놓습니다. 예를 들어 `{"room":"cities","wall":"back","work":"window"}`는 두 도시 구역의 가벽 뒷면에 〈노을을 담은 창〉을 겁니다. 왼쪽 벽은 `front`, 오른쪽 벽은 `right`입니다. 한 벽에 한 점씩 설치합니다.
4. `npm test`로 방 추가와 재배치, 작품 전환 시 해설 취소를 검증합니다. 실제 편성은 전시실을 열 때 읽어 설치 위치 충돌과 누락된 참조를 검사합니다.

## Unity Web 빌드

[Windows 실빌드 기록과 실행 절차](unity-validation.md)를 먼저 확인합니다. 저장된 플레이어는 Unity 6000.7.0f1에서 빌드했습니다. <code>scripts\win\Start-Gallery.cmd</code>는 이 플레이어를 재사용하고 <code>scripts\win\Start-Gallery.cmd --verify</code>는 설치된 Editor로 복사본을 다시 빌드합니다. 아래는 저장소의 기준 버전을 직접 사용하는 절차입니다.

[전시 설계와 치수표](gallery.md)에서 각 계층의 책임을 확인할 수 있습니다. Unity는 홀의 메시와 재질, 카메라, 광선 선택을 처리합니다. 도슨트, 한국어 라벨, 전시 편집과 관람 경로는 브라우저에서 실행됩니다. 두 렌더러는 한 번에 하나만 빌드합니다.

1. 프로젝트 루트에서 `npm ci`, `npm run prepare:unity`를 실행합니다. `unity/Exhibition.json`은 Unity 편집기용 도면입니다. 공개 웹은 접속할 때 JSON에서 도면을 생성하므로 편집실의 변경 사항도 즉시 보입니다.
2. [프로젝트에 지정된 Unity](../../unity/ProjectSettings/ProjectVersion.txt)과 Web Build Support를 설치하고 Unity Hub에서 `unity/`를 엽니다. `Assets/Hall.unity`는 실행할 때 오브젝트를 생성합니다. Play로 벽, 작품, 충돌, W A S D 이동과 마우스 드래그를 점검합니다. 한글 벽 라벨과 바닥 조명 텍스처, 도슨트는 웹 통합 화면에서 확인합니다.
3. Web 플랫폼으로 전환해 **Gallery → Build Web**을 실행합니다. 활성화된 에디터를 명령줄로 사용할 때는 저장소 루트에서 `Unity -batchmode -quit -projectPath "$PWD/unity" -buildTarget WebGL -executeMethod Gallery.Editor.GalleryBuild.Web`을 사용합니다.
4. `npm run build:unity`로 웹 화면과 `build/Unity/Build` 파일을 `dist/`에 합칩니다. `npx vite preview`로 열고 개발자 도구에서 `#stage`의 `data-engine` 값이 `unity`인지 확인합니다. Unity 플레이어 자체의 기본 HTML은 전시 데이터를 전달하는 화면이 없어 단독으로 관람에 쓸 수 없습니다.
5. `npm test`와 .NET 10 SDK의 `dotnet run --project tools/GalleryChecks`로 편성, 거리, 액자, 이미지 비율과 보행을 검사합니다. 실제 웹 빌드에서는 입구와 여섯 작품의 방향, 라벨, 걸어가기, 확대, 도슨트와 시사본을 확인합니다.

### 공개 배포

#### 웹 화면과 전시 데이터만 바꿀 때

`npm test`와 `npm run build:release`를 실행하고 `npm run preview`로 확인합니다. 공개 플레이어는 [해시 목록](../../release/Unity/sha256.json)으로 고정합니다. 현재 태그가 없는 목록은 저장소에 이미 있는 네 파일을 사용합니다. 태그가 있는 목록은 해당 GitHub Release에서만 받습니다. 두 경우 모두 네 파일의 SHA-256, WASM 형식, Unity.data의 빌드 버전을 검사합니다. 실패하면 게시 단계로 넘어가지 않습니다.

#### Unity 코드나 셰이더를 바꿀 때

1. [Windows 검증 절차](unity-validation.md)에 따라 Play Mode와 로컬 WebGL을 확인합니다. 브라우저에서 `#stage[data-engine="unity"]`, 작품 선택, 한글 라벨, 터치, 음성과 자막을 점검합니다.
2. 빌드한 폴더에서 `npm run stage:unity`를 실행합니다. Git이 무시하는 `build/release/Unity/`에 네 파일과 `sha256.json`을 생성합니다. 태그는 파일 해시로 결정합니다. 현재 공개판은 그대로 유지됩니다.
3. [GitHub Releases](https://github.com/cromshield-hub/gallery/releases)에서 후보 목록의 `tag`와 같은 이름으로 공개 릴리스를 만듭니다. `Unity.loader.js`, `Unity.framework.js`, `Unity.wasm`, `Unity.data` 네 파일을 이름 변경이나 압축 없이 첨부합니다. 같은 태그의 파일을 교체하지 않습니다.
4. 후보의 `sha256.json`만 저장소의 `release/Unity/sha256.json`에 복사합니다. `npm run build:release`로 실제 릴리스 파일을 받아 검증하고 `npm run verify:unity`로 최종 화면을 확인합니다. 첫 전환에 성공한 뒤에만 기존 네 바이너리를 Git 추적에서 제거합니다. 과거 커밋은 유지합니다.
5. 소스와 해시 목록을 함께 검토합니다. main 반영 후 [Publish gallery](../../.github/workflows/pages.yml)의 공개 주소 검사 결과를 확인합니다. 장애가 발생하면 이전 소스와 해시 목록을 포함한 커밋으로 되돌립니다. 이전 태그와 첨부 파일은 보존합니다.

기존 플레이어를 조립하는 경로에는 Unity 계정이 필요 없습니다. 플레이어와 목록이 모두 없는 경우 Pages는 Three.js 미리보기를 게시합니다. GameCI는 이 경우에만 자격 정보를 설정한 운영자가 수동으로 선택할 수 있습니다.

## 전시 홀과 해설의 근거

퐁피두센터 한화가 공개한 1전시실 면적 약 1,400㎡와 층고 7m, 층별 안내도의 외곽 비례를 기준으로 폭 25.5m, 길이 55m로 모델링했습니다. 설계사 사진에서 확인한 격자 천장, 곡면 가벽, 기둥, 벤치를 반영했습니다. 가벽과 작품의 위치는 이 습작전의 동선에 맞춰 정했습니다. [미술관 안내](https://www.centrepompidou-hanwha.kr/visit/museum-info) · [설계사 전경](https://www.wilmotte.com/en/projects/centre-pompidou-x-hanwha-seoul/)

- 고향의 음악 교육과 벨라의 회고록은 샤갈의 연보에서 확인할 수 있습니다. [샤갈 연보](https://www.marcchagall.com/en/biography)
- 두 사람의 결혼과 고향에 대한 이야기는 원작 속 상징과 가족의 연대기를 함께 참고했습니다. [에펠탑의 신랑 신부](https://www.centrepompidou.fr/fr/ressources/media/7ecTB0S) · [포도주 잔을 든 이중 초상화](https://www.marcchagall.com/en/discovery/themes/self-portrait/double-portrait-glass-wine-1918)
- 서커스 연작, 작업실 창가의 자화상과 오페라 극장 천장화의 제작 과정은 샤갈 작품별 자료를 참고했습니다. [볼라르 서커스](https://www.marcchagall.com/fr/decouverte/themes/cirque/cirque-vollard-le-clown-au-cheval-blanc-1927) · [손가락이 일곱 개인 자화상](https://www.marcchagall.com/en/discovery/themes/self-portrait/self-portrait-seven-fingers-1913) · [오페라 극장 천장화](https://www.marcchagall.com/fr/decouverte/themes/musique/plafond-de-lopera-de-paris-1964)

## 시연 자료

도슨트가 언급하는 샤갈 작품의 배경은 [퐁피두센터 한화 전시 소개](https://www.centrepompidou-hanwha.kr/exhibition/detail?seq=174)를 참고했습니다. 전시 이미지는 내장 이미지 생성 도구로 제작한 독립 습작과 가상의 한강 풍경입니다.

### [dream.png](../../public/data/artworks/chagall-studies/images/dream.png)

> Create ONE original panoramic painted triptych texture for a virtual museum, a landscape 3:1 aspect ratio, ideally 3072 x 1024. Precisely THREE EQUAL WIDTH painted panels edge to edge with hard joins at 1/3 and 2/3, no gaps, borders or divider lines. Three distinct independent art compositions with all major subjects fully inside their respective third. This is the flat fine art image itself, paint covering the entire image area to all edges. A lyrical modernist dream of cities and lovers. Rich gouache and weathered oils on canvas, confident loose broken contours, layered translucency, broad angular expressive brushmarks, early 20th century modernist visual poetry, tactile luminous rich pigment. LEFT THIRD: crimson orange sun, an enormous inclined face of a woman with black hair and below a tiny violinist in a verdant teal village of peaked cottages. CENTER THIRD: two lovers in profile, cream and scarlet, suspended cheek to cheek above Paris rooftops with the Eiffel Tower and a little village in the sky, in a dazzling deep ultramarine and cerulean night with a little golden moon. RIGHT THIRD: vivid cobalt blue circus night, beautifully drawn white horse leaping through a bright vermilion red hoop, tiny acrobat and stars. Original new compositions, no replicas of existing works. No text, signatures, logos or frames.

### [echo.png](../../public/data/artworks/chagall-studies/images/echo.png)

> Create ONE original panoramic painted triptych texture for a virtual museum, a landscape 3:1 aspect ratio, ideally 3072 x 1024. Precisely THREE EQUAL WIDTH painted panels edge to edge with hard joins at 1/3 and 2/3, no gaps, borders or divider lines. Three distinct independent art compositions with all major subjects fully inside their respective third. This is the flat fine art image itself, paint covering the entire image area to all edges. A lyrical modernist dream of cities and lovers. Rich gouache and weathered oils on canvas, confident loose broken contours, layered translucency, broad angular expressive brushmarks, early 20th century modernist visual poetry, tactile luminous rich pigment. LEFT THIRD: pale yellow and emerald fields dotted with tiny houses embracing a very large ochre golden cello and a red bird. CENTER THIRD: wide open cobalt shutters of a window with a little green vase of large poppies overlooking a luminous pink sunset on a river between two distinct cities. RIGHT THIRD: teal black night sky, billowing gold drapes and a single enormous luminous white dove in midflight above a midnight blue big top. Original new compositions, no replicas of existing works. No text, signatures, logos or frames.

### [river.png](../../public/data/artworks/chagall-studies/images/river.png)

> Ultra realistic panoramic architectural backdrop photograph of Seoul seen across the Han river from an elevated riverside vantage point at late golden hour in spring. Calm glowing pale blue water with ripples, sunset light on textured water, a long low concrete bridge receding across the middle, layers of hazy delicate blue mountains and soft clusters of distant modern city towers in muted grey blues, warm light coming from the left, clear hazy warm ivory pale sky with delicate peach cloud streaks. Horizon exactly in middle. Full bleed landscape panorama 3:1. For use as a background texture. Only the landscape, no foreground, no frames or windows or walls, no text.


## 전시용 세로형 이미지

기존 세 폭의 각 패널을 독립적인 습작으로 확장했습니다. 다음은 내장 이미지 도구에 전달한 편집 지시입니다.

### [violin.png](../../public/data/artworks/chagall-studies/images/violin.png)

> Edit this existing triptych for a gallery. Create just ONE portrait format standalone canvas, EXACT aspect 1056x1248, by extracting and extending the LEFT panel only: giant tilted face with closed eyes, red sun, violinist with hat at lower left and small green village. Keep that ONE panel composition, figures, palette, textured brushstrokes, exactly recognizable. Outpaint vertically for the new taller aspect ratio, keeping the whole scene within its edges, preserving proportions and character. Show only the flat painting, paint covering the entire canvas edge to edge. No frame, no signature, no typography, no side panels, no other subjects.

### [night.png](../../public/data/artworks/chagall-studies/images/night.png)

> Edit this existing triptych for a gallery. Create just ONE portrait format standalone canvas, EXACT aspect 1088x1200, by extracting and extending the CENTER panel only: two faces with eyes closed floating over Paris, with the Eiffel tower to the right, a village directly above the tower, yellow moon in blue. Keep that ONE panel composition, figures, palette, textured brushstrokes, exactly recognizable. Outpaint vertically for the new taller aspect ratio, keeping the whole scene within its edges, preserving proportions and character. Show only the flat painting, paint covering the entire canvas edge to edge. No frame, no signature, no typography, no side panels, no other subjects.

### [leap.png](../../public/data/artworks/chagall-studies/images/leap.png)

> Edit this existing triptych for a gallery. Create just ONE portrait format standalone canvas, EXACT aspect 976x1280, by extracting and extending the RIGHT panel only: white horse through the vermilion hoop, trapeze acrobat upper left, red striped big top below. Keep that ONE panel composition, figures, palette, textured brushstrokes, exactly recognizable. Outpaint vertically for the new taller aspect ratio, keeping the whole scene within its edges, preserving proportions and character. Show only the flat painting, paint covering the entire canvas edge to edge. No frame, no signature, no typography, no side panels, no other subjects.

### [cello.png](../../public/data/artworks/chagall-studies/images/cello.png)

> Edit this existing triptych for a gallery. Create just ONE portrait format standalone canvas, EXACT aspect 896x1536, by extracting and extending the LEFT panel only: keep the golden cello in full from scroll to endpin, red bird on cello, two adult lovers at its base, distant green hills and small village with bell tower. Extend the sky and the valley foreground. Keep that ONE panel composition, figures, palette, textured brushstrokes, exactly recognizable. Outpaint vertically for the new taller aspect ratio, keeping the whole scene within its edges, preserving proportions and character. Show only the flat painting, paint covering the entire canvas edge to edge. No frame, no signature, no typography, no side panels, no other subjects.

### [window.png](../../public/data/artworks/chagall-studies/images/window.png)

> Edit this existing triptych for a gallery. Create just ONE portrait format standalone canvas, EXACT aspect 1104x1280, by extracting and extending the CENTER panel only: azure shutters flanking sunset over a river and poppies in green vase. Keep that ONE panel composition, figures, palette, textured brushstrokes, exactly recognizable. Outpaint vertically for the new taller aspect ratio, keeping the whole scene within its edges, preserving proportions and character. Show only the flat painting, paint covering the entire canvas edge to edge. No frame, no signature, no typography, no side panels, no other subjects.

### [dove.png](../../public/data/artworks/chagall-studies/images/dove.png)

> Edit this existing triptych for a gallery. Create just ONE portrait format standalone canvas, EXACT aspect 976x1296, by extracting and extending the RIGHT panel only: white dove, yellow drapes and moon, blue tent with little people below. Keep that ONE panel composition, figures, palette, textured brushstrokes, exactly recognizable. Outpaint vertically for the new taller aspect ratio, keeping the whole scene within its edges, preserving proportions and character. Show only the flat painting, paint covering the entire canvas edge to edge. No frame, no signature, no typography, no side panels, no other subjects.
