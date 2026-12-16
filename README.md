# 강 위의 미술관

[2026 크리스마스 특별전 · 눈이 내리면, 그림이 깨어난다](doc/project/christmas.md) — 기본 주소에서 바로 입장합니다. [전시 선택](https://cromshield-hub.github.io/gallery/?exhibitions)에서 다른 전시도 열 수 있습니다. 그림을 확대하면 음악과 움직임이 시작됩니다.

[코드와 데이터 폴더 안내](doc/project/structure.md) · [전시 파일 만들기와 교체 방법](doc/project/exhibitions.md) · 준비된 폴더에서는 `Open-Gallery.cmd`로 편집실과 Unity WebGL을 엽니다.

[전시 관람](https://cromshield-hub.github.io/gallery/) · [전시 편집실](https://cromshield-hub.github.io/gallery/?edit) · [기획과 전시 설계](doc/project/gallery.md) · [설치와 운영](doc/project/prototype.md)

퐁피두센터 한화에서 영감을 받은 가상 전시 홀입니다. 크리스마스 특별전 입구에서 [종이인형 극장](https://cromshield-hub.github.io/gallery/eve.html)과 [스케이트 애니메이션](https://cromshield-hub.github.io/gallery/skating.html)을 열 수 있습니다. [샤갈 전시](https://cromshield-hub.github.io/gallery/?gallery=chagall)에는 샤갈을 주제로 만든 AI 습작 여섯 점을 샤갈 작품의 기록된 크기에 맞춰 걸었습니다. 목록에서 작품들의 상대적 크기를 비교하고, 조이스틱이나 W A S D로 걷다가 그림 앞에서 한국어 해설을 들을 수 있습니다.

**Unity Web** 프로젝트는 [unity/](unity/)에 있습니다. 저장소의 기준 버전은 6000.3.8f1입니다. 배포용 플레이어는 Windows의 Unity 6000.7.0f1에서 별도 복사본으로 빌드했습니다. 웹 화면은 입력, 작품 목록, 도슨트, 편집실을 담당합니다. GitHub Pages는 release/Unity의 해시를 확인하고 플레이어와 웹 화면을 함께 게시합니다. Three.js 미리보기는 같은 데이터를 사용합니다.

`npm ci` 이후 `npm start`로 미리보기를 열 수 있습니다. `npm run prepare:unity`는 편집기에서 확인할 설치 도면을 갱신합니다. Unity에서 웹 빌드를 만든 뒤 `npm run build:unity`로 배포 파일을 만듭니다. 세부 절차와 빌드 설정은 [운영 안내](doc/project/prototype.md)를 참조하세요.

[Windows에서 Codex CLI로 Unity 작업 이어가기](doc/project/cli-handoff.md)

Windows에서 [Start-Gallery.cmd](Start-Gallery.cmd)를 실행하면 저장된 WebGL 플레이어의 무결성과 브라우저 동작을 검사한 뒤 로컬 전시가 열립니다. 다시 빌드할 때는 <code>Start-Gallery.cmd --verify</code>로 설치된 Unity 6 에디터에서 별도 복사본을 사용합니다. Unity 설치 프로그램은 호출하지 않습니다. [Unity 전환 상태와 Windows 검증 절차](doc/project/unity-validation.md)

[Windows x64 독립 실행판과 한국어 음성 설치 방법](doc/project/windows.md) · 개인 감상용 원작 도판은 PC에만 저장합니다. 공개 WebGL 전시는 AI 습작을 유지합니다.
