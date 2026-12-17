# 달빛 나팔꽃 · morning-glory-v1

전깃줄의 왼쪽에서 오른쪽으로 저음부터 고음까지 배치한다. 꽃잎 다섯 골이 풀리며 나팔 모양으로 벌어지고, 소리가 잦아들면 꽃봉오리로 돌아간다. 강한 소리에는 금빛 꽃가루가 더 많이 흘러내린다.

## 다른 무대에서 사용하기

Three.js 0.187.0과 ES 모듈로 검수했다. 극장, 옥탑, 오디오 플레이어와 독립적이다. 왼쪽 끝에서 오른쪽 끝으로 향하는 곡선을 넘긴다. 단위는 미터다. 전선과 잎은 각 무대에 속한다.

```js
import * as T from 'three'
import {morningGlory, preset} from './index.js'

const wire = new T.CatmullRomCurve3([
 new T.Vector3(-2, 3, 0), new T.Vector3(0, 2.6, 0), new T.Vector3(2, 3, 0)
])
const flowers = morningGlory(wire, {config:preset, face:new T.Vector3(0,0,1)})
scene.add(flowers.group)
// 매 프레임 호출한다. 정지 중에도 호출해야 잔여 꽃가루가 사라진다.
flowers.tick({dt:1/60, playing:true, bands, bpm:110, quiet:false, lights:true})
// 무대를 완전히 정리할 때 flowers.dispose()를 호출한다.
```

- `bands`는 낮은 주파수부터 정렬한 0~1 세기 배열이다. 옥탑은 33개 대역을 15송이로 묶는다. `null`이면 잦아든다. `dt`는 초 단위다. `lights`는 켜기와 끄기, `quiet`는 집중 모드다. 이 모듈은 음원에 접근하거나 소리를 내지 않는다.
- `preset.json`의 count, radius, palette는 송이 수, 반지름, 꽃잎 색이다. response의 threshold는 최소 신호, attack과 release는 피고 지는 시간 상수, hold는 짧은 소리를 유지할 시간, rest는 대기 시 벌어진 정도다.
- pollen의 perSecond와 limit은 한 송이의 최대 초당 방출량과 전체 입자 수 상한이다. lifetime은 초, fall과 drift는 m 단위다. 높은 음량에서도 입자 수에 상한이 있다.
- 안암동 검수 링크는 `/radio/studio/origin/index.html?view=flowers`다. 미리 듣기를 누르거나 내 음악을 고른다. 유튜브의 실제 음역을 읽으려면 탭 소리 연결이 필요하다.

## 로컬 보관

Node.js 24에서 `node effects.mjs effects.sqlite`로 목록을 본다. `node effects.mjs effects.sqlite extract morning-glory-v1 ./flowers`로 새 폴더에 꺼낸다. 같은 ID를 덮어쓸 수 없다. 새 버전을 등록할 때는 preset의 id를 바꾼 뒤 `node effects.mjs effects.sqlite save ./flowers ./flowers/preview.jpg`를 실행한다. 원본 모듈과 설정을 웹 빌드에 포함하며 SQLite는 작업 폴더에만 둔다.
