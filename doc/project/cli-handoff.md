# 강 위의 미술관 · Windows Codex CLI 인수인계

## 작업 기준

공개 전시는 Unity WebGL로 운영한다. [Windows 빌드와 검증 기록](unity-validation.md)을 참고한다. 작업 전 main의 최신 커밋과 미커밋 변경 사항을 확인한다. 로그인과 라이선스는 빌드 PC에서 관리하며 계정 정보와 로그를 업로드하지 않는다.

## 로컬 실행

Windows PowerShell에서 저장소 루트를 사용한다. Git, Node.js 24, .NET 10 SDK, Unity Hub 로그인 및 활성 라이선스, [프로젝트에 지정된 Unity](../../unity/ProjectSettings/ProjectVersion.txt)과 Web Build Support를 확인한다. 다른 경로에 설치했다면 현재 세션의 $env:UNITY_EDITOR에 Unity.exe 절대 경로를 지정한다. 같은 프로젝트가 이미 열려 있으면 저장되지 않은 작업을 보존한 뒤 에디터 잠금을 해결한다.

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
4. 검증한 빌드에만 `npm.cmd run stage:unity`를 실행한다. [배포 절차](prototype.md#공개-배포)에 따라 GitHub Release의 플레이어와 저장소의 해시 목록을 맞춘다. `npm.cmd run build:release`로 조립한 최종 dist도 다시 검사한다. 개인 도판, 라이선스, GitHub 비밀값은 추가하지 않는다.
5. GitHub Actions의 Publish gallery 성공을 확인하고 공개 URL에서 Unity 구동과 주요 기능을 다시 검증한다. 장애 시 기존 작업을 보존하면서 전환 커밋을 되돌려 서비스를 복구한다. 실제 검증 결과와 남은 문제를 doc/project에 기록한다.
