# Rooftop Radio

[안암동 2003 옥탑방](https://cromshield-hub.github.io/gallery/radio/?stage=origin) · [옥상 밴드](https://cromshield-hub.github.io/gallery/radio/?stage=band) · [청계천](https://cromshield-hub.github.io/gallery/radio/?stage=stream)

갤러리 공개판은 안암동 2003 옥탑방 평상에 나긍정과 장미 신사가 나란히 앉은 장면에서 시작합니다. [나긍정 가까이 보기](https://cromshield-hub.github.io/gallery/radio/?stage=origin&view=na)에서 표정과 귀걸이의 움직임을 볼 수 있습니다. [기타 가까이 보기](https://cromshield-hub.github.io/gallery/radio/?stage=origin&view=guitar)에서 미리 듣기를 누르면 장미 신사가 꽃을 입에 물고 기타를 칩니다. 상단에서 무대를 바꿔도 재생하던 음악은 이어집니다. YouTube 재생 중 **탭 소리 연결**에서 현재 탭과 탭 오디오 공유를 선택하면 소리에 반응합니다. 지원되지 않는 브라우저에서는 내 음악이나 마이크를 사용할 수 있습니다.

## 독립 실행

옥상 밴드와 청계천은 이 폴더만 복사해 Node.js 22.16 이상에서 실행할 수 있습니다. 안암동까지 포함하려면 저장소 루트에서 `npm ci` 후 `npm start`를 실행하고 `/radio/`를 엽니다. 안암동은 이웃 폴더 `character-library/`의 표정과 액세서리를 사용합니다.

```sh
npm ci
npm test
npm start
```

브라우저에서 [로컬 플레이어](http://127.0.0.1:5275/)를 엽니다. 시작할 때 빌드하므로 수정 후 다시 시작합니다.

## 배포와 재사용

`npm run build`가 생성하는 `dist/index.html`과 `dist/deck.ogg`를 같은 디렉터리에 올립니다. 서버 API나 Unity는 필요 없습니다. URL 뒤에 `?stage=stream`을 붙이면 청계천에서 시작합니다. 기존 곡 공유 링크에는 무대와 곡, 사용자가 맞춘 박자가 담깁니다.

다른 앱에서는 결과물 두 파일을 정적 경로에 복사하거나 [빌드 함수](build.mjs)에 출력 디렉터리를 전달합니다. 같은 사이트에서 다음과 같이 열 수 있습니다.

```html
<iframe src="./radio/index.html" title="Rooftop Radio"
  allow="autoplay; fullscreen; microphone; display-capture"></iframe>
```

[무대 구성과 캐릭터 재사용](ARCHITECTURE.md)
