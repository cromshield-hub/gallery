# 강 위의 미술관 · 폴더 안내

그림과 원고를 교체할 때는 **public/data**부터 연다. 패키징된 관람용 폴더에서는 같은 내용이 **dist/data**에 있다. 전시 안내판에서 관람객이 보는 제목은 galleries/index.json에, 실제 입장 후 표시되는 전시명과 소개는 각 전시 명세에 있다.

## 실행과 빌드 경로

| 위치 | 역할 |
| --- | --- |
| [scripts/win](../../scripts/win/) | Windows 실행기. 소스에서 시작할 때는 `Start-Gallery.cmd`, 이미 만든 dist를 열 때는 `Open-Gallery.cmd` |
| [tools](../../tools/) | 전시 선택, 도면 생성, 패키징과 검증. 운영체제 공통 명령은 [package.json](../../package.json)에 정의 |
| [unity](../../unity/) | Unity 프로젝트. Editor 버전은 ProjectSettings/ProjectVersion.txt에서 읽음 |
| build/ | 로컬 빌드, 검증 캡처와 배포 후보. Git에서 제외 |
| [release/Unity](../../release/Unity/) | 공개 플레이어의 해시 목록. 첫 GitHub Release 전환 전까지 기존 네 파일도 보관 |
| dist/ | 웹 화면과 전시 파일, 선택한 렌더러가 합쳐진 정적 사이트. 빌드할 때 교체 |

## 편집할 파일 찾기

| 바꾸려는 내용 | public/data 안의 파일 | 연결 기준 |
|---|---|---|
| 전시 선택 화면, 표지 | [galleries/index.json](../../public/data/galleries/index.json) | 전시 ID와 표지 작품 ID |
| 전시명, 순서, 설치 위치 | [galleries/chagall.json](../../public/data/galleries/chagall.json) · [galleries/rousseau.json](../../public/data/galleries/rousseau.json) | tour의 room, wall, work |
| 홀 폭과 길이, 벽 색, 벤치 | [spaces/chagall.json](../../public/data/spaces/chagall.json) · [spaces/rousseau.json](../../public/data/spaces/rousseau.json) | layout과 rooms |
| 작품 제목, 치수, 소장처, 이미지 | [artworks/chagall-studies/collection.json](../../public/data/artworks/chagall-studies/collection.json) · [artworks/rousseau/collection.json](../../public/data/artworks/rousseau/collection.json) | 작품 ID와 images 폴더 아래 파일 |
| 짧은 해설, 긴 이야기, 문답 | [docents/ko/chagall-studies.json](../../public/data/docents/ko/chagall-studies.json) · [docents/ko/rousseau.json](../../public/data/docents/ko/rousseau.json) | 작품 ID |

### 그림 한 점이 벽에 걸리기까지

샤갈 습작전의 첫 작품은 다음처럼 배치된다.

```json
{"room": "memory", "wall": "front", "work": "violin"}
```

- **memory**는 공간 파일에서 찾는다. 첫 구역의 이름과 벽 색상을 가져온다.
- **front**는 왼쪽 가벽 앞면이다. right는 오른쪽 가벽, back은 뒤쪽 전시면이다.
- **violin**은 습작 〈마을 위의 선율〉의 ID다. 작품 목록에서는 이미지와 실제 크기를, 한국어 원고에서는 해설과 문답을 가져온다.

제목을 바꿔도 같은 작품이면 ID를 유지한다. 다른 작품으로 바꿀 때는 새 ID를 정한다. 순서나 위치만 바꿀 때는 tour만 편집한다. 모든 경로는 웹에서 제공되는 최상위 폴더 기준이다. 외부 원고를 쓰는 전시는 작품 ID마다 원고가 하나씩 있어야 한다.

현재 전시 하나에 공간 파일, 작품 목록, 원고 파일을 하나씩 연결한다. 전시용 JSON의 space, collection, docent 경로를 교체하면 다른 구성을 사용할 수 있다. 한 전시에 여러 작품 목록을 자동으로 합치는 기능은 두지 않았다. 기존 원고 내장형 파일과 배열형 공간 파일도 읽는다.

## 코드의 역할

| 역할 | 웹 src | Unity Assets/Gallery |
|---|---|---|
| Model | models · 작품과 원고 구조 | Models · 전시, 작품, 설치물과 위치, 애니메이션 정의 |
| Logic | logic · 배치, 경로, 충돌, 파일 검증 | Logic · 설치 규칙과 도슨트 재생 |
| ViewModel | viewmodels · 관람과 편집 상태 | ViewModels · 작품 상세, 현재 문장과 재생 버튼 |
| Controller | controllers · 보행, 화면 회전, 작품 선택 | Presentation/Controllers · 입력과 카메라, Unity 연결 |
| View | views · 전시 선택, 편집, 관람, 렌더링 | Presentation/Views · 3D 홀, 패널과 움직이는 그림 |
| Infrastructure | infrastructure · 전시 읽기, 브라우저 저장과 음성 | Presentation/Infrastructure · 설치 경로와 외부 도록 |

웹의 main.js가 전시 데이터와 화면을 연결한다. Windows와 웹의 장면 데이터는 같은 배치 함수로 만든다. Unity의 Models, Logic, ViewModels는 UnityEngine 참조가 없는 별도의 어셈블리다. DesktopVisit의 입력, UI, 애니메이션 파일은 여전히 하나의 partial 클래스에 속한다.

## 공개 범위와 검증

- public/data에는 공개용 콘텐츠를 둔다. 샤갈 폴더 이름의 studies는 AI 습작을 뜻한다. 개인 감상용 원작 도판은 public과 저장소에 넣지 않는다.
- tools/data/private/chagall에는 Windows에서 쓰는 원고와 출처 목록이 있다. 이 이름은 웹 패키지 제외를 뜻한다. 저장소에는 포함되므로 비밀 정보는 저장하지 않는다. 바이올린 애니메이션 설정은 tools/data/animations/violin.json에 있다.
- unity/Exhibition.json은 에디터용 생성물이다. public/data를 수정한 후 에디터용 도면이 필요할 때 `npm run prepare:unity`를 실행한다.
- `npm test`로 데이터 연결, 위치와 원고 보존, 기존 초안 및 Unity 메타데이터를 검사한다. [실행 및 전시 교환 방법](exhibitions.md)도 참고한다.
