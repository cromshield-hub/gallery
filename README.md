# 강 위의 미술관

[![〈크리스마스이브〉 속 식탁과 난로 사이를 아이들의 눈높이에서 바라본 실제 전시 화면](doc/project/screenshots/christmas-eve.jpg)](https://cromshield-hub.github.io/gallery/eve.html)

## [▶ 크리스마스 특별전 입장하기](https://cromshield-hub.github.io/gallery/)

[다른 전시 고르기](https://cromshield-hub.github.io/gallery/?exhibitions) · [루프탑 라디오 듣기](https://cromshield-hub.github.io/gallery/radio/) · [내 전시 만들기](https://cromshield-hub.github.io/gallery/?edit)

[**Rooftop Radio**](rooftop-radio/)는 독립 실행할 수 있는 음악 플레이어입니다. [안암동 2003 옥탑방](https://cromshield-hub.github.io/gallery/radio/?stage=origin), [옥상 밴드](https://cromshield-hub.github.io/gallery/radio/?stage=band), [청계천 건반 듀엣](https://cromshield-hub.github.io/gallery/radio/?stage=stream)을 바로 열 수 있습니다. 갤러리는 시작 및 빌드 시 `npm run build:radio`로 두 배포 파일을 `public/radio/`에 가져옵니다.

## 전시 소개

[**눈이 내리면, 그림이 깨어난다**](doc/project/christmas.md)에서는 여덟 점의 그림을 확대하면 음악과 함께 장면이 움직입니다. [전시실 입구](doc/project/screenshots/christmas-hall.jpg) 왼쪽의 [〈크리스마스이브〉](https://cromshield-hub.github.io/gallery/eve.html)로 들어가 식탁 옆 아이들에게 다가가 보세요. 인사를 건네는 아이들과 쿵쿵따를 할 수 있습니다. [〈얼음 위의 풍경〉](https://cromshield-hub.github.io/gallery/skating.html)에서는 얼어붙은 강을 가로지르는 남매를 따라가 보세요.

[**샤갈, 한 화면에 사는 두 도시**](https://cromshield-hub.github.io/gallery/?gallery=chagall)에서는 AI 습작 여섯 점을 원작의 기록된 치수에 맞춰 걸었습니다. 작품 목록에서 크기를 비교하고 그림 앞에서 한국어 해설을 들어 보세요. 개인 감상용 원작 도판은 로컬 PC에만 보관합니다.

| 관람 동작 | 컴퓨터 | 휴대폰 |
| --- | --- | --- |
| 걷기 | W A S D · Shift를 누르면 달리기 | 화면 왼쪽의 조이스틱 |
| 둘러보기 | 마우스 오른쪽 버튼을 누른 채 드래그 | 화면 드래그 |
| 작품 감상 | 그림을 클릭해 다가간 뒤 다시 클릭 | 그림을 눌러 다가간 뒤 다시 누르기 |

## 로컬에서 빠르게 실행하기

Node.js 24와 npm을 준비하고 저장소 루트에서 실행하세요. Windows, macOS, Linux에서 같은 명령을 사용합니다.

```sh
npm ci
npm start -- --exhibition=christmas
```

브라우저에 Three.js 미리보기가 열립니다. 샤갈전은 `--exhibition=chagall`로 바꾸세요. `npm start`만 실행하면 터미널에 접속 주소가 표시됩니다. 루소전은 `npm run prepare:art`로 도판을 받은 뒤 `--exhibition=rousseau`로 엽니다.

음악과 특별 연출까지 포함한 **공개판과 같은 Unity WebGL 전시**는 아래 명령으로 확인합니다. Unity 에디터 설치 없이 기존 플레이어를 사용합니다.

```sh
npm run build:release
npm run preview -- --exhibition=christmas
```

## 아키텍처

전시 구성과 작품 치수의 기준은 [public/data](public/data/)입니다. [웹 앱](src/)이 전시 파일을 읽어 설치 위치와 관람 동선을 계산합니다. 관람 입력, 작품 목록, 도슨트와 편집실도 웹에서 처리합니다.

| 용도 | 렌더러 | 확인할 내용 |
| --- | --- | --- |
| 관람 및 배포 | [Unity WebGL](unity/) | 전시 홀의 조명과 재질, 보행, 작품 선택, 웹 화면과의 연동 |
| 편집 중 미리보기 | Three.js | 같은 전시 데이터로 작품 순서, 배치, 크기와 동선 확인 |

두 렌더러는 한 번에 하나씩 빌드합니다. `npm test`로 전시 데이터와 동작을 검사하고, 최종 화면은 Unity 빌드에서 검증합니다.

## 제작과 운영

- [기획과 전시 설계](doc/project/gallery.md) · [코드와 데이터 구조](doc/project/structure.md) · [전시 파일 만들기와 교체](doc/project/exhibitions.md)
- [Unity 빌드와 공개 배포](doc/project/prototype.md) · [에디터 버전 기준](unity/ProjectSettings/ProjectVersion.txt) · [브라우저 검증 기록](doc/project/unity-validation.md)
- [Windows 실행기](scripts/win/) · [Windows 독립 실행판과 한국어 음성](doc/project/windows.md) · [CLI 작업 안내](doc/project/cli-handoff.md)
