# 장미 신사

이 폴더는 갤러리와 루프탑 라디오에서 독립적으로 사용한다. 모델을 확인하려면 작업 폴더의 `Atelier.html`을 연다. 모델과 정지 화면은 이 파일에 내장된다. Blender 파일과 SQLite 다운로드도 쓰려면 같은 폴더의 파일들을 함께 보관한다.

## 다른 프로젝트로 가져가기

Node.js 24에서 `extract.mjs`와 `characters.sqlite`만으로 추출할 수 있다. 파일을 덮어쓰지 않는다.

```sh
node extract.mjs characters.sqlite
node extract.mjs characters.sqlite rose-v1-lee full.glb
node extract.mjs characters.sqlite rose-v1 smile.glb smile wink
node extract.mjs characters.sqlite rose-v1-lee cuffs.glb signature
```

GLB의 장면과 애니메이션을 함께 불러온다. Three.js 사용 예시는 다음과 같다. 매 프레임 `mixer.update(deltaSeconds)`를 호출한다.

```js
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const {scene,animations}=await new GLTFLoader().loadAsync('./cuffs.glb')
world.add(scene)
const mixer=new THREE.AnimationMixer(scene)
const clip=THREE.AnimationClip.findByName(animations,'signature')
mixer.clipAction(clip).setLoop(THREE.LoopOnce,1).play()
```

최초 원본 `rose-v1`은 19개, `rose-v1-lee`는 35개 신체 회전축이 있고 표정은 별도로 움직인다. GLB는 노드의 회전과 위치, 크기, 모프 가중치를 사용한다. 다른 엔진에서는 이 채널과 정점 색상, 양면 재질, KHR_materials_unlit 지원을 확인한다. Unity Humanoid 리타기팅은 별도 작업이다.

## 원본과 데이터

- `library.json`에 모델, 표정, 동작, 두 사람의 배치를 정의한다. `timeline.js`에서 초 단위 키 사이를 보간한다. 각 키의 곡선은 그 키로 들어오는 구간에 쓰인다. 모든 동작은 기본 자세에서 시작하고 끝난다.
- `models`, `assets`, `joints`에 모델 버전 ID와 기본 파일, 재생용 파일, 부모 관절, 로컬 위치 xyz와 회전 xyzw, 크기 xyz를 담는다. `expressions`, `tweens`, `motions`, `keyframes`, `overrides`, `motion_models`에 동작과 호환성 정보를 담는다. `pairs`와 `pair_members`는 합본 GLB와 각 모델의 가로 위치(m), 회전(rad), 시작 지연(s)을 담는다.
- `rose.js`는 공통 신체 축과 장미 신사의 펜선에 맞춘 표정, 커프스 동작을 정의한다. 새 모델을 추가할 때는 `bake.js`에 해당 얼굴과 관절 연결 방식을 등록한다. 원본 사진과 개인정보는 라이브러리에 포함하지 않는다.
- DB는 빌드할 때 다시 생성한다. 새 버전은 별도의 ID를 쓰고 기존 파일을 보관한다. 추출 시 선택한 클립만 애니메이션 목록에 남기며 바이너리 버퍼는 유지한다.

## 작업 폴더 재생성

저장소 루트에서 실행한다. 작업 폴더에는 최초 원본 `original.glb`, 관절 버전 `lee.glb`, `Rose-Lee.blend`가 필요하다. 원본은 DB의 assets 테이블에도 보관된다.

```sh
node character-library/build.mjs ../Rooftop-Atelier
node rooftop-radio/atelier/preview.mjs ../Rooftop-Atelier radio/studio
node character-library/verify.mjs ../Rooftop-Atelier/characters.sqlite
```

검수용 정지 화면은 작업 폴더의 모델 이름과 시점별 PNG를 사용한다. 검수장은 공개 배포 경로에서 분리한다.

## 장미 신사의 표정과 액세서리

`personas.json`은 모델별 습관과 시간, 강도를 저장한다. 모델을 하나만 불러온 뒤 프로필을 바꿀 수 있다. `classic`은 원래 공연 표정이고 `lee`는 코끝을 찡긋하는 버릇, 집중할 때의 입술, 윙크를 사용한다. `mannerisms.js`는 프레임마다 입력을 받아 표정 강도를 계산한다. 현재 연결된 렌더러는 안암동 공연의 펜선 모델이다. GLB의 기존 모션 트랙은 유지된다.

기존 DB에 반영하려면 `node personas.mjs characters.sqlite`를 실행한다. 새 DB를 만들 때도 같은 데이터가 들어간다. 앱에서는 `SELECT profile FROM personas WHERE model=? AND id=?`로 읽어 JSON을 파싱한다. 오프라인 웹 검수판은 같은 JSON을 빌드할 때 포함한다.


`accessories.json`의 안경은 두 표정 모두에 장착할 수 있다. DB에서는 `SELECT asset FROM accessories WHERE model=? AND id=?`로 장착 위치 등 메타데이터를 읽는다. 안경테는 펜선 모델이 직접 그린다. 코끝 움직임이 안경 착용 여부에 영향을 받지 않도록 액세서리 목록을 표정과 별도로 전달한다. 공연 화면은 브라우저에 선택한 프로필 ID와 착용한 액세서리 ID 목록만 저장한다.
