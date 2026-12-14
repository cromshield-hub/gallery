# 강 위의 미술관 · Windows Codex CLI 인수인계

## 다음 작업

사용자는 Windows PC에 Unity를 설치했다고 알렸다. 이 PC에서 실제 Unity WebGL 빌드와 브라우저 검증을 마친 후 기존 [GitHub Pages](https://cromshield-hub.github.io/gallery/)를 Unity로 전환한다. 한국어로 진행 상황과 결과를 설명하고 실제 실행 스크린샷을 보여 준다. 로그인과 약관 동의는 사용자에게 맡긴다. 계정 비밀번호, 라이선스 파일, 전체 로그를 업로드하지 않는다. 로컬에서 계속하므로 이전 채팅의 ZIP 파일은 필요 없다.

- 저장소는 cromshield-hub/gallery, 브랜치는 main이다. 먼저 git status와 원격 최신 커밋을 확인하고 미커밋 작업을 보존한다.
- 기존 기준 a7a9e87에서 a57d62d로 조명, 그림자, 설치 확인과 로컬 빌드 배포 경로를 추가했다. 공개 검증 당시 렌더러는 Three.js였다. Unity 전환을 검증할 때까지 기존 서비스를 유지한다.
- 클라우드에서는 JS 테스트 8개, .NET 설치 규칙 검사, Unity 참조 라이브러리 C# 컴파일을 통과했다. 실제 Editor 실행은 라이선스 부재로 막혔고 이후 로컬 명령 재시도에서는 X 디스플레이가 없었다. Windows 라이선스, Play Mode, WebGL, 음성 출력, Unity 화면은 미검증이다.
- README.md, doc/project/gallery.md, doc/project/prototype.md, .github/workflows/pages.yml을 먼저 확인한다.

## 로컬 실행

Windows PowerShell에서 저장소 루트를 사용한다. Git, Node.js 24, .NET 10 SDK, Unity Hub 로그인 및 활성 라이선스, Unity 6000.3.8f1과 Web Build Support를 확인한다. 다른 경로에 설치했다면 현재 세션의 $env:UNITY_EDITOR에 Unity.exe 절대 경로를 지정한다. 같은 프로젝트가 이미 열려 있으면 저장되지 않은 작업을 보존한 뒤 에디터 잠금을 해결한다.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run prepare:unity
dotnet run --project tools/GalleryChecks
npm.cmd run unity:local
npx.cmd vite preview --host 127.0.0.1 --port 4173 --strictPort
```

각 명령의 종료 코드를 확인한다. unity:local은 도면을 갱신하고 실제 에디터로 Hall.unity를 연다. Play Mode에서 카메라 높이, 작품별 이미지와 콜라이더 광선 교차를 검사하고 성공 시 별도 Editor 프로세스에서 WebGL을 빌드해 dist에 통합한다. 자동 커밋이나 배포는 없다. 실패하면 build/Play.log, build/PlayCheck.txt, build/Build.log 중 생성된 파일과 Unity 콘솔을 확인하고 원인을 수정한 후 재실행한다. 처음 생성된 ProjectSettings와 패키지 잠금 파일은 변경을 검토한다.

## 공개 전 확인

1. 로컬 http://127.0.0.1:4173/ 에서 실제 브라우저로 #stage[data-engine="unity"]와 캔버스 렌더링을 모두 확인한다. 평면 보기나 preview는 Unity 성공으로 간주하지 않는다. 콘솔, 네트워크, WebAssembly 오류를 해결한다.
2. 데스크톱과 모바일에서 입구, 보행과 시점, 벽과 벤치 충돌, 여섯 작품 앞뒤 방향과 라벨, 확대와 크기 비교, 한국어 짧은 해설과 긴 이야기, 질문 복귀, 자막, 일시정지와 이어듣기, ?edit 초안 시사를 확인한다. 음성이 실제로 들렸는지와 자막 대체 여부를 구분한다. 스크린샷은 build 아래에 저장한다.
3. Model과 Logic은 순수 C#을 유지하고 웹과 Unity의 중복 계산을 줄인다. 실제 크기 1 unit = 1m, 이미지 비율, AI 습작 표시와 출처, 자유 보행, VR 제외를 유지한다. 높은 한 홀, 곡면 가벽, 조명과 마감은 실제 렌더링을 보고 개선하며 추정치는 문서에 남긴다.
4. 로컬 검증 성공 후에만 npm.cmd run stage:unity 및 npm.cmd run build:release를 실행한다. 최종 dist도 다시 검사한다. release/Unity의 플레이어 네 파일과 sha256.json, 검토한 소스 및 문서만 선별 커밋해 main으로 푸시한다. 변경된 Unity 코드와 플레이어가 일치해야 한다. 라이선스나 GitHub 비밀값은 추가하지 않는다.
5. GitHub Actions의 Publish gallery 성공을 확인하고 공개 URL에서 Unity 구동과 주요 기능을 다시 검증한다. 장애 시 기존 작업을 보존하면서 전환 커밋을 되돌려 서비스를 복구한다. 실제 검증 결과와 남은 문제를 doc/project에 기록한다.
