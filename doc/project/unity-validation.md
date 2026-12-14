# 강 위의 미술관 · Unity 전환 검증

## 2026년 12월 14일 기록

기준은 main의 6667777이다. unity/webgl-validation 브랜치는 GitHub Pages를 게시하지 않는다. [기존 공개 전시](https://cromshield-hub.github.io/gallery/)는 Three.js를 유지한다. 이번 검사에서 Unity Editor 실행, WebGL 빌드와 한국어 음성 청취는 확인하지 못했다.

| 대상 | 확인한 내용 |
| --- | --- |
| Windows 호스트 | Hub의 라이선스 기록에서 Personal 활성화 성공을 확인했다. 설치된 6000.7.0f1과 Web Build Support는 지정 버전 6000.3.8f1과 구분한다. |
| WSL2 작업 환경 | Ubuntu 24.04 x64, Node 24.20.0. 네트워크와 Windows 프로세스 실행 제한으로 로컬 설치와 Editor 실행이 막혔다. GitHub에서 소스와 이미지 전체를 복원하고 커밋과 트리 해시를 확인했다. |
| [공개 주소와 기준 빌드 검사](https://github.com/cromshield-hub/gallery/actions/runs/49269611385) | Chromium 1440 × 900 및 390 × 844 터치 에뮬레이션. preview 렌더러, 화면 픽셀, 입구 복귀, 여섯 작품 확대, 짧은 해설과 긴 이야기, 일시정지와 질문 복귀, 데스크톱 편집실 뒷면 배치가 통과했다. 음성 합성 출력은 별도로 확인해야 한다. |
| [변경 브랜치 검사](https://github.com/cromshield-hub/gallery/actions/runs/49270328839) | JS 테스트 10개, 도면 재생성 비교, .NET 10의 순수 C# 설치 검사 6점, Three.js 브라우저 검사를 통과했다. Presentation과 Editor 어셈블리는 이 .NET 검사 범위 밖에 있다. |

### 공개 전시의 기준 화면

아래는 공개 주소에서 캡처한 Three.js 화면이다. 모바일에서 설명 라벨의 오른쪽이 잘리는 현상을 확인해 브랜치에서 세로 화면 감상 위치를 옮겼다. 이 화면에는 변경 사항이 아직 적용되지 않았다.

![공개 전시 입구](screenshots/three-entrance.jpg)

[휴대폰 비율에서 첫 작품을 선택한 화면](screenshots/three-mobile.jpg)

## Windows에서 바로 관람하기

[Windows용 소스 ZIP](https://github.com/cromshield-hub/gallery/archive/refs/heads/unity/webgl-validation.zip)을 다운로드하고 파일 탐색기에서 **모두 압축 풀기**를 선택한다. 내 PC의 다운로드 폴더처럼 드라이브 문자로 시작하는 경로에 풀고, 그 안의 [Start-Gallery.cmd](../../Start-Gallery.cmd)를 두 번 클릭한다. 압축 창이나 WSL 공유 경로에서 바로 열면 명령 프롬프트가 UNC 경고를 표시할 수 있다.

실행기는 먼저 Windows 로컬 앱 데이터 폴더로 이동한다. 작업에 필요한 소스와 이미지만 새 폴더에 복사한 다음 그 안에서 PowerShell 스크립트와 Unity를 실행한다. 명령 창에 표시되는 Local working directory가 드라이브 문자로 시작하는지 확인한다. 로그인 또는 약관 동의 화면이 나오면 Hub에서 처리한다. 실행 중에는 명령 창을 열어 둔다.

Play Mode와 WebGL 빌드 및 브라우저 검사가 모두 통과하면 기본 브라우저에 [내 PC의 전시실](http://127.0.0.1:4173/)이 열린다. WASD나 조이스틱으로 걷고 드래그로 시선을 돌린다. 작품을 누르면 다가가고, 다시 누르면 확대한다. 명령 창에서 Ctrl+C로 서버를 종료한다. 이 실행은 내 PC에서만 볼 수 있으며 공개 서비스는 바뀌지 않는다.

실패하면 창에 표시되는 단계와 실행 폴더를 확인한다. 아래는 자동으로 브라우저를 열지 않고 검증만 하는 방법이다.

## Windows에서 독립 실행

실행기는 Unity 에디터나 Web Build Support를 내려받지 않는다. 설치된 에디터 중 Web Build Support가 있는 6000.3.8f1을 우선한다. 없으면 그보다 최신인 Unity 6 정식 버전을 찾고, 호환 후보가 없으면 안내와 함께 멈춘다. 예를 들어 6000.7.0f1만 설치된 PC에서는 복사본의 ProjectVersion.txt에만 그 버전을 지정한다. 원본의 기준 버전은 유지된다. 버전 선택 검사는 에디터의 실제 빌드 성공을 보장하지 않는다. Windows PowerShell에서 이 브랜치의 루트를 기준으로 실행한다. 로그인과 약관 확인은 Hub에서 본인이 진행한다.

```powershell
.\tools\verify-windows.ps1
```

- 기본 설치 위치는 Program Files 아래 Unity Hub의 Editor 폴더다. 환경 변수 UNITY_EDITOR에 Unity.exe 경로를 명시하면 해당 설치본을 우선한다. 설치된 다른 버전은 제거하지 않는다.
- Windows 로컬 앱 데이터의 RiverGallery 아래 실행별 고유 폴더에 소스와 전시 파일을 복사한다. 원본 프로젝트와 기존 작업 폴더는 변경하지 않는다. Web Build Support에 포함된 Node.js나 PC의 호환 버전을 먼저 사용한다. 둘 다 없으면 해당 실행 폴더에만 공식 ZIP을 받아 SHA-256을 확인하고 압축을 푼다. 실행 뒤 필요 없는 복사본은 직접 정리할 수 있다.
- 내장 Node 모듈만으로 도면을 만들고 Play Mode 및 WebGL 빌드를 시작한다. 빌드 성공 후 npm ci, npm test, npm run build:unity로 웹 화면을 통합한다. Play Mode에서 눈높이, 작품 이미지 비율과 중심 높이, 실제 시선에서 가리는 물체가 있는지 확인한다. 입구 렌더링의 색상 수와 오류 셰이더 색을 검사하고 build/screenshots/editor/entrance.png에 저장한다. 한글 라벨의 글자와 바닥의 조명 텍스처는 웹에서 입힌다.
- Play Mode가 통과하면 새 Editor 프로세스에서 WebGL을 빌드한다. 실패 시 실행 폴더의 build/Play.log, PlayCheck.txt, Build.log를 확인한다. 계정 정보나 로그 전체를 커밋하지 않는다.
- 빌드에 성공하면 스크립트가 Playwright를 설치하고 사용 가능한 Windows Edge가 있으면 이를 사용한다. Edge가 없을 때만 Chromium을 설치한다. 이후 npm run verify:unity로 dist를 127.0.0.1의 4173 포트에 띄운다. 검사 후 서버를 닫는다. 수동으로 브라우저 테스트만 준비할 때는 npm install --no-save --package-lock=false playwright@1.56.1 및 npx playwright install chromium을 실행한다.
- build/screenshots/unity에서 입구와 모든 작품의 방향, 라벨, 크기 비교, 자막과 시사본을 점검한다. 실제 기기에서 자유 보행과 회전, 벤치와 가벽 충돌, 음성 및 자막 동기화를 확인한다. Windows 스크립트는 배포나 자격 증명 저장을 수행하지 않는다.

## 설치와 렌더링

- JS가 편성과 동선을 계산하고 scenePlan이 눈높이와 충돌 여유를 포함해 Unity에 전달한다. Model과 Logic은 UnityEngine을 참조하지 않는다. 웹과 Editor 모두 1단위가 1m다. Unity는 브라우저와 반대인 Z축만 변환한다.
- 벤치와 가벽의 곡선은 단면을 따라 40구간으로 이어진 메시를 사용한다. 천장 격자, 바닥 줄눈과 반사광은 셰이더에서 근사한다. 실제 공간의 [공식 안내](https://www.centrepompidou-hanwha.kr/visit/museum-info)에서 확인한 1전시실 약 1,400㎡와 층고 7m를 기준으로 했다. [설계사 사진](https://www.wilmotte.com/en/projects/centre-pompidou-x-hanwha-seoul/)과 [기존 설계 기록](gallery.md)을 참고했다. 폭 25.5m, 길이 55m, 격자 간격 14cm, 바닥 모듈 1.5m, 곡률과 조명 위치는 시각적 추정이다. 이번 조사에서는 층별 안내 SVG를 다시 열 수 없어 도면의 세부 비례는 재검증하지 못했다.
- 작품 치수는 [출처별 치수표](gallery.md)와 대조했다. AI 습작의 제작 표시 credit과 크기 참고 작품의 작가 referenceArtist는 별도다. 작가와 치수, 출처를 작품별로 관리한다. 새 전시에서는 이미지 사용 허가, credit, referenceArtist, reference, date, sizeSource와 해설을 함께 검토한다.
- [샤갈 연보](https://www.marcchagall.com/en/biography)의 음악 수업과 사진 수습 시절, [퐁피두센터 해설](https://www.centrepompidou.fr/fr/ressources/media/7ecTB0S)의 천사와 촛대, [이중 초상화 자료](https://www.marcchagall.com/en/discovery/themes/self-portrait/double-portrait-glass-wine-1918)의 이다, [파리 오페라 천장화](https://www.marcchagall.com/fr/decouverte/themes/musique/plafond-de-lopera-de-paris-1964)의 제작 과정과 공개일을 확인했다. 마지막 습작에서 크기 기준인 푸른 서커스와 해설 소재인 천장화를 구분했다.

## 배포 전 확인

1. 검증한 실행 폴더에서 npm run stage:unity로 네 파일과 해시를 만들고 npm run build:release 후 npm run verify:unity로 다시 검사한다. 파일당 100 MiB 초과, 변조, 누락 또는 잘못된 WASM은 패키징에서 거부한다.
2. 원본 브랜치에 같은 소스와 검증한 release/Unity만 반영한다. 자동 생성된 프로젝트 설정은 차이를 검토하고 재현에 필요한 경우 반영한 뒤 다시 빌드한다. unity/ 브랜치 검사에서 release/Unity가 있으면 Unity로, 없으면 Three.js로 브라우저 테스트를 실행한다. 실패 시 main에 반영하지 않는다.
3. [운영 안내](prototype.md)에 따라 main에 반영하고 Publish gallery가 성공한 뒤 아래 명령으로 실제 공개 주소를 검사한다. 문제가 있으면 전환 커밋만 되돌린다.

```powershell
npm.cmd run test:browser -- unity https://cromshield-hub.github.io/gallery/
```
