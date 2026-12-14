# 강 위의 미술관

[전시 관람](https://cromshield-hub.github.io/gallery/) · [전시 편집실](https://cromshield-hub.github.io/gallery/?edit) · [기획과 전시 설계](doc/project/gallery.md) · [설치와 운영](doc/project/prototype.md)

퐁피두센터 한화에서 영감을 받은 가상 전시 홀입니다. 샤갈을 주제로 만든 AI 습작 여섯 점을 샤갈 작품의 기록된 크기에 맞춰 걸었습니다. 목록에서 작품들의 상대적 크기를 비교하고, 조이스틱이나 W A S D로 걷다가 그림 앞에서 한국어 해설을 들을 수 있습니다.

**Unity Web** 프로젝트는 [unity/](unity/)에 있습니다. 기준 버전은 6000.3.8f1이며, Web Build Support와 활성화된 에디터가 필요합니다. 웹 화면은 입력, 작품 목록, 도슨트, 편집실을 담당합니다. Unity 빌드를 설정하기 전까지 GitHub Pages에서는 같은 데이터를 사용하는 Three.js 미리보기를 제공합니다.

`npm ci` 이후 `npm start`로 미리보기를 열 수 있습니다. `npm run prepare:unity`는 편집기에서 확인할 설치 도면을 갱신합니다. Unity에서 웹 빌드를 만든 뒤 `npm run build:unity`로 배포 파일을 만듭니다. 세부 절차와 빌드 설정은 [운영 안내](doc/project/prototype.md)를 참조하세요.

[Windows에서 Codex CLI로 Unity 작업 이어가기](doc/project/cli-handoff.md)

Windows에서 [Start-Gallery.cmd](Start-Gallery.cmd)를 실행하면 이미 설치된 Unity 6 에디터로 별도 복사본을 빌드하고 검사한 뒤 로컬 전시가 열립니다. Unity 설치 프로그램은 호출하지 않습니다. [Unity 전환 상태와 Windows 검증 절차](doc/project/unity-validation.md)
