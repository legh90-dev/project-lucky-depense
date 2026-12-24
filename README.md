# PROJECT LUCKY DEFENSE (임시명)

판타지 왕국을 지키는 모바일 세로형 랜덤 소환 디펜스 RPG. Phaser 3 · TypeScript · Vite.

## 실행

Node.js 22 이상에서:

```bash
npm install
npm run dev      # 개발 서버 (같은 Wi-Fi의 휴대폰은 터미널에 표시되는 Network 주소로 접속)
npm test         # 게임 규칙 테스트
npm run build    # 타입 검사 + dist/ 빌드
npm run preview  # 빌드 결과 확인
```

## 구조

```
src/
  config/   balance(밸런스 수치) · layout(반응형 배치) · assets(이미지 경로 표)
  data/     heroes(영웅 8종) · grades(등급, 소환 확률, 판매가)
  core/     GameSession(소환·합성·판매 규칙, Phaser 비의존) · random
  scenes/   PreloadScene · GameScene
  ui/       TopBar · BoardView · BottomPanel · Button · Toast · theme
public/assets/   이미지 (현재는 임시 SVG)
tools/           임시 SVG 생성기 (npm run assets)
tests/           규칙 테스트
```

규칙은 `core`, 표시는 `ui`에만 둔다. 화면은 `GameSession`의 상태를 읽어서 그린다.

## 이미지 교체

`public/assets`에 파일을 넣고 `src/config/assets.ts`의 경로를 바꾼다. 영웅 이미지는 투명 배경의 정사각형, 발끝이 아래쪽에 오도록 한다.

## 현재 규칙

- 소환 20골드. 확률: 일반 72% · 희귀 22% · 영웅 5% · 전설 1%
- 같은 영웅 3명 합성 → 다음 등급의 랜덤 영웅. 전설은 합성 불가
- 초당 5골드 수입은 전투 보상이 생기기 전까지의 임시 규칙

## 미구현

적·웨이브 진행·자동 전투·승패, 자동 소환, 전투 성장·영구 성장, 저장, 사운드, 영웅 위치 이동
