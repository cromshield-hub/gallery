# 강 위의 미술관 Windows판

## 바로 관람하기

Windows에서 Win + R을 누르고 아래 경로를 연다. 빌드에 성공하면 이 바로가기가 새 버전을 가리킨다.

```text
%LOCALAPPDATA%\RiverGallery\RiverGallery.lnk
```

이 바로가기를 바탕 화면에 복사해도 된다. 실행 파일만 옮기면 데이터와 Unity 런타임이 누락된다. Windows판은 브라우저와 웹 서버 없이 실행된다. 작품 정보 링크만 기본 브라우저로 열린다.

| 조작 | 기능 |
| --- | --- |
| W A S D, Shift | 걷기, 빠른 걸음 |
| 마우스 드래그, 휠 | 시점 회전, 확대 |
| 바닥 클릭 | 직선으로 이동하고 장애물 앞에서 정지, 다시 클릭하면 멈춤 |
| 작품 또는 라벨 클릭, 방향키 좌우 | 감상 거리로 이동, 이전·다음 작품 |
| Tab, Home | 작품 목록, 입구 |
| 스페이스 | 짧은 해설 시작, 일시정지, 이어듣기 |
| F1, F2, F3 | 화면 안내 숨기기, 품질 전환, FPS와 프레임 간격 표시 |
| F4 | 모니터 수직 동기화와 120 FPS 제한 사이 전환, 선택 저장 |
| Esc | 그림만 보기 해제, 목록 닫기, 이전 관람 위치로 돌아가기 |
| 자막 아래의 분할선 클릭 | 해당 문장부터 해설 재생 |

### 관람 흐름

입구에서는 이동 안내가 잠시 보인 뒤 사라진다. 작품에 마우스를 올리면 제목을 확인할 수 있다. 작품을 누르면 카메라가 왼쪽의 감상 영역을 기준으로 구도를 잡는다. 오른쪽에 작품 정보, 도슨트, 출처, 이동 순서로 표시한다. 그림만 보기를 누르면 전체 화면으로 전환하며, 다시 클릭하거나 Esc를 누르면 해설이 돌아온다. 돌아가기는 처음 작품을 선택한 위치로 복귀하고, 감상 중 이동 키를 누르면 현재 그림 앞에서 계속 걷는다.

작품 목록은 한 페이지에 여섯 점을 보여 준다. 목록을 연 동안 도슨트가 멈추며 닫으면 재생을 이어간다. 실제 크기 비교 화면은 여섯 작품의 중심 높이와 가로·세로 치수를 같은 축척으로 표시한다.

라벨과 자막의 높이를 분리했다. 한국어는 실제 글꼴에서 단어 폭을 측정해 줄을 바꾼다. 긴 제목은 두 줄까지 공간을 확보하고 메타데이터 시작 위치를 조정한다. 자막은 선택 탭과 문장 이동 막대 사이에서만 표시한다. Windows의 맑은 고딕과 바탕 글꼴을 사용해 1024 × 768, 1280 × 720, 1280 × 800, 1920 × 1080, 2560 × 1440, 3440 × 1440에서 여섯 제목과 48개 문장의 배치 계산을 검사했다. 글자 폭 계산 검사는 실제 창 렌더링 검사와 구분한다.

전시 편집은 [웹 편집실](https://cromshield-hub.github.io/gallery/?edit)을 사용한다. 웹 편집실의 브라우저 저장본은 Windows 설치에 자동 동기화되지 않는다.

## 설치와 새 빌드

Windows x64에 Unity Hub의 Unity 6 에디터, Windows Mono 플레이어와 Web Build Support가 설치된 환경을 사용한다. 빌드 도구는 Web Build Support에 포함된 Node.js와 npm을 이용한다. 에디터나 허브를 설치하는 동작은 없다. 저장소의 6000.3.8f1을 유지하고 Windows에서 빌드할 사본에만 선택된 에디터 버전을 기록한다.

1. 소스를 내려받아 압축을 풀고 Windows 명령 프롬프트에서 `Build-Windows.cmd --neural`을 실행한다. 최초에는 도록, 이미지 디코더, 한국어 음성 모델과 ONNX 런타임을 받는다. 기본 명령 `Build-Windows.cmd`는 신경망 모델이 없을 때 설치된 한국어 SAPI 음성을 사용한다. 두 음성이 모두 없으면 자막을 제공한다. 미술관 실행 후 신경망 음성 합성이 진행되므로 콘솔에 Korean voice ready가 표시될 때까지 기다린다.
2. 실행기는 네트워크 경로에서도 로컬 드라이브로 전환한 뒤 입력 파일을 `%LOCALAPPDATA%\RiverGallery\native-*`에 복사한다. 빌드 로그는 이곳의 `Windows.log`이고 첫 실행 로그는 `Player.log`이다.
3. Unity가 Win64 Mono 릴리스 플레이어를 빌드한 뒤 설치 도면과 라벨, 해설을 `Windows\Exhibition`에 기록한다. 첫 실행 시 `-galleryCheck`를 사용해 입구, 두 가지 동기화 설정에서 각각 4초간의 이동, 여섯 작품의 시야와 선택을 검사한다. 입구, 각 작품, 작품 목록, 실제 크기 비교 화면의 PNG가 `Windows`에 남는다. 일반 실행은 자동 검사를 생략한다.
4. 도록 또는 전시 순서를 바꾸려면 기존 전시 JSON과 `tools/desktop/docent.json`의 ID를 맞춘다. `tools/desktop/catalogue.mjs`는 배치와 도슨트 자료를 결합한다. 현재 전시를 바꿀 때 모델과 배치 로직은 유지할 수 있다. 파일을 교체한 뒤 실행기를 다시 사용한다.

## 한국어 음성 교체

`Update-Voice.cmd`는 Supertonic 3의 F1 프리셋, `Update-Voice.cmd M1`은 M1 프리셋으로 직전에 설치한 전시의 해설을 교체한다. 이때 Unity 빌드는 생략된다. 재생 중인 음성은 트랙을 다시 선택하면 변경된다. 음성은 특정 해설가를 모사하지 않는다.

[Supertonic 3](https://huggingface.co/supertone-oss-archive/supertonic-3/tree/main/onnx)의 약 398MB 모델은 최초 한 번 받는다. [모델 라이선스](https://huggingface.co/supertone-oss-archive/supertonic-3/blob/main/LICENSE)와 파일을 로컬의 RiverGallery 하위 Supertonic3 폴더에 보관한다. [공식 Node.js 예제](https://github.com/supertone-oss-archive/supertonic/tree/1e9799e964ea4c0dad7cde993b65c3c813a7b373/nodejs)의 도우미 파일은 커밋과 SHA-256을 고정했다. 합성은 로컬 CPU에서 수행하고 원고는 전송하지 않는다. 자막의 연도를 한국어 발음으로 변환하고 문장별로 합성한다. 22,050 Hz 모노 PCM으로 변환하고 음량과 양 끝의 파형을 다듬는다. 모든 문장의 합성을 마친 뒤 적용한다. 실패하면 동일 명령으로 생성된 문장을 재사용한다. 최종 음성 정보는 전시 폴더의 `Voice.txt`에 남는다.

## 원작과 개인 감상용 자료

[샤갈의 연보](https://www.marcchagall.com/en/biography)와 다음 도록을 참고해 한국어 대본을 별도로 썼다. 작품의 감정과 의미에 관한 질문은 감상 제안이다. 작품 정보의 순서는 가로 × 세로이며 1 Unity 단위는 1m다.

| 작품 | 크기 | 자료 |
| --- | --- | --- |
| 바이올린 연주자 | 158 × 188 cm | [샤갈 공식 도록](https://www.marcchagall.com/en/discovery/materials/pigment/fiddler-1913) · [작품 사진](https://www.washingtonpost.com/entertainment/theater_dance/marc-chagall-the-french-painter-who-inspired-the-title-fiddler-on-the-roof/2014/10/23/0230b382-5480-11e4-ba4b-f6333e2c0453_story.html) |
| 에펠탑의 신랑 신부 | 136.5 × 150 cm | [Centre Pompidou](https://www.centrepompidou.fr/fr/ressources/oeuvre/ckXbAp) · MNAM-CCI, Hélène Mauri, Dist. GrandPalaisRmn |
| 볼라르 서커스, 백마와 광대 | 48.2 × 63 cm | [샤갈 공식 도록](https://www.marcchagall.com/fr/decouverte/themes/cirque/cirque-vollard-le-clown-au-cheval-blanc-1927) |
| 포도주 잔을 든 이중 초상화 | 137 × 235 cm | [Centre Pompidou](https://www.centrepompidou.fr/fr/ressources/oeuvre/3dyrFo3) · Bertrand Prévost, MNAM-CCI |
| 손가락이 일곱 개인 자화상 | 117 × 135.5 cm | [샤갈 공식 도록](https://www.marcchagall.com/fr/decouverte/themes/autoportrait/autoportrait-aux-sept-doigts-1913) |
| 푸른 서커스 | 175.8 × 232.5 cm | [샤갈 공식 도록](https://www.marcchagall.com/en/discovery/themes/circus/blue-circus-1952) · [Centre Pompidou](https://www.centrepompidou.fr/en/ressources/oeuvre/cXbzog9) |

작품 © Marc Chagall / ADAGP, Paris. 원작 도판과 출처는 개인 PC의 `%LOCALAPPDATA%\RiverGallery\Chagall`에만 저장한다. 개인 감상 범위와 공개 이용은 구분한다. [저작권법 제30조](https://www.law.go.kr/LSW/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1033063043)와 [샤갈 유산 관리처의 복제 및 공개 이용 안내](https://www.marcchagall.com/en/rights-and-reproductions)를 참조한다. 공개 전시와 재배포에 필요한 권리는 확인되지 않았다. 작품 파일과 원작이 보이는 캡처는 GitHub와 Pages에 포함하지 않는다. 공개 WebGL판의 AI 습작은 기존 명칭과 설명을 유지한다.

이미지를 받지 못하면 해당 작품의 습작과 그 습작에 맞는 설명을 함께 사용한다. 소장처가 이미지 파일이나 주소를 바꾸면 `tools/desktop/sources.json`과 원본을 대조한다. 자동 검사는 크기와 비율을 확인하며 작품의 진위를 판정하지 않는다. 바이올린 연주자 사진의 촬영용 색상표는 해당 파일 해시가 일치할 때만 화면에서 제외한다. 퐁피두센터에서 가져온 두 도판은 세로 800픽셀로 확대 선명도에 한계가 있다.

## 렌더링과 측정

고화질은 4배 MSAA, 바닥 반사용 보조 카메라, 표면 거칠기에 따른 밉맵과 1회 계산한 바닥 접촉 그림자를 이용한다. 반사 화면은 긴 쪽 가로 1024픽셀까지이며 시점이 바뀌지 않으면 다시 그리지 않는다. 성능 모드는 반사 카메라를 생략하고 2배 MSAA를 사용한다. 조명과 석재·목재·금속의 표현은 전시 전용 셰이더에서 계산한다. 벽에 비치는 빛과 액자 그림자는 위치와 치수에 맞춰 계산한 근사치다. 공간은 실측 복원이 아니며 기존 전시 도면의 추정치가 유지된다.

2026년 12월 14일 Windows의 Unity 6000.7.0f1, Direct3D 12, RTX 4070 SUPER에서 2560 × 1440 고화질로 여섯 작품을 선택했다. 첫 메뉴 포함 빌드의 3초 이동 구간이 평균 120.2 FPS였다. 이전 설정은 120 FPS를 목표로 제한했다. 이 수치는 장시간 측정이나 WebGL과의 동일 조건 비교에는 사용할 수 없다.

## 합성 완료된 음성 팩

[Render Korean docent](https://github.com/cromshield-hub/gallery/actions/workflows/docent.yml)는 저장소의 한국어 대본으로 F1과 M1 두 음색을 합성한다. 사용자의 로컬 설치에는 접근하지 않는다. Actions 실행 결과의 Korean-Docent 압축 파일은 14일간 보관한다. 압축을 풀고 Preview-F1.wav와 Preview-M1.wav를 들어 본 뒤 같은 이름의 Apply-F1.cmd 또는 Apply-M1.cmd를 실행한다. 원작 6점이 모두 있고 자막이 일치하는 경우만 설치된다. 모델과 런타임을 다운로드할 필요가 없다.

## 수직 동기화와 프레임 간격

Windows에서는 수직 동기화를 기본으로 켠다. F4로 바꾸면 다음 실행에도 선택이 유지된다. [Unity의 프레임 제한 설명](https://docs.unity3d.com/ja/6000.0/ScriptReference/Application-targetFrameRate.html)에 따라 동기화와 소프트웨어 제한을 동시에 적용하지 않는다. 마우스 드래그는 이동량을 누적한 뒤 실제 프레임 간격을 반영해 회전에 나눠 적용한다.

F3 표시의 P99는 최근 약 1초 동안 측정한 프레임 간격의 99번째 백분위수다. 예를 들어 60Hz에서 매 갱신마다 한 프레임을 그리면 이상적인 간격이 약 16.7ms다. 이 값에 비해 P99가 지속적으로 높다면 긴 프레임이 반복되는지 살펴본다.

빌드 직후에는 수직 동기화 해제와 120 FPS 제한으로 한 번, 수직 동기화를 켜고 한 번 같은 이동과 회전을 수행한다. 각 모드에서 0.7초 준비한 후 4초를 측정하고 저장된 설정으로 복귀한다. 화면 캡처와 PNG 인코딩은 측정 구간에서 제외한다. Player.log의 Walk 행에서 간격의 중앙값, P95, P99, 최대값, 연속 간격 차이의 P95(jitter95)와 목표 간격의 1.5배를 넘은 횟수(long)를 확인한다. gpuSamples가 0이면 GPU 시간은 측정 불가다. 앱 프레임 시작 간격과 그래픽 처리 시간은 실제 패널의 화면 갱신 시각 또는 입력 지연과 구분한다.

입구의 검은 가로선은 상단 안내의 명암 그라데이션을 보간할 때 텍스처 가장자리에서 반대편의 어두운 색을 읽어 생겼다. 끝부분을 투명하게 하고 텍스처의 경계값을 유지하도록 변경했다. 입구 캡처에서 그라데이션 경계 주변 세 줄을 검사한다. 네 픽셀마다 주변 두 줄보다 녹색 채널이 10단계 넘게 낮은 점을 센다. 한 줄의 15%를 넘으면 오류를 기록한다.
