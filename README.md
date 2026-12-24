# PROJECT LUCKY DEFENSE (임시명)

판타지 왕국을 지키는 모바일 세로형 랜덤 소환 디펜스 RPG. Phaser 3 · TypeScript · Vite.

## 실행

Node.js 22 이상에서:

```bash
npm install
npm run dev      # 개발 서버 (같은 Wi-Fi의 휴대폰은 터미널에 표시되는 Network 주소로 접속)
npm test         # 규칙·전투·밸런스 테스트
npm run balance  # 자동 플레이 600판으로 승률 확인
npm run build    # 타입 검사 + dist/ 빌드
npm run preview  # 빌드 결과 확인
```

## 구조

```
src/
  config/   balance(전역 밸런스) · battlefield(전투 좌표·경로) · layout(반응형) · assets(이미지 경로)
  data/     heroes(8종) · grades(등급) · monsters(일반 5·보스 1) · waves(20웨이브 구성)
  core/     GameSession(경제·합성·승패) · Battle(이동·공격 계산) · random   ← Phaser 비의존
  scenes/   PreloadScene · GameScene(입력 → 세션, 전투 알림 → 연출)
  ui/       BattleView · EffectsView · BoardView · TopBar · StatusBar · BottomPanel · ResultPanel …
public/assets/   이미지 (현재는 임시 SVG)
tools/           임시 SVG 생성기 (npm run assets)
tests/           테스트와 자동 플레이 봇
```

- 규칙은 `core`, 표시는 `ui`에만 둔다. `Battle`은 `BattleEvent`로 알리기만 하고 화면을 알지 못한다.
- 전투는 1000×600 고정 좌표와 1/30초 고정 간격으로 계산한다. 화면 크기나 프레임이 난이도에 영향을 주지 않는다.
- 움직이지 않는 도형은 `theme.ts`의 `bake()`로 텍스처화한다. (Graphics를 그대로 두면 매 프레임 다시 계산된다)

## 이미지 교체

`public/assets`에 파일을 넣고 `src/config/assets.ts`의 경로를 바꾼다. 투명 배경의 정사각형, 발끝이 아래쪽이 기준이며 몬스터는 오른쪽을 바라보게 그린다.

## 현재 규칙

- 소환 20골드. 확률: 일반 72% · 희귀 22% · 영웅 5% · 전설 1%
- 같은 영웅 3명 합성 → 다음 등급의 랜덤 영웅. 전설은 합성 불가
- 20웨이브, 5웨이브마다 보스. 최종 보스를 처치하면 승리, 왕국 HP가 0이 되거나 최종 보스가 성문을 통과하면 패배
- 골드: 초당 5(임시) + 처치 + 보스 특별 보상 + 웨이브 클리어 보상
- 성기사: 전체 공격력 +12%, 왕국 피해 -10% (중첩, 상한 48%·50%)

## 미구현

자동 소환, 전투 성장·영구 성장, 저장, 사운드, 영웅 위치 이동, 일시정지, 플레이어 스킬
