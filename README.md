# PROJECT LUCKY DEFENSE (임시명)

판타지 왕국을 지키는 모바일 세로형 랜덤 소환 디펜스 RPG. Phaser 3 · TypeScript · Vite.

## 실행

Node.js 22 이상에서:

```bash
npm install
npm run dev      # 개발 서버 (같은 Wi-Fi의 휴대폰은 터미널에 표시되는 Network 주소로 접속)
npm test         # 규칙·전투·밸런스·에셋 규격 테스트
npm run balance  # 자동 플레이 600판으로 승률 확인
npm run build    # 타입 검사 + dist/ 빌드
npm run preview  # 빌드 결과 확인
npm run assets   # 스프라이트시트·이펙트·맵 이미지 다시 생성
```

## 구조

```
src/
  config/   balance(전역 밸런스) · battlefield(전투 좌표·경로) · layout(반응형)
            assets(파일 경로) · animations(시트 규격·동작·타격 프레임·이펙트)
  data/     heroes(8종) · grades(등급) · monsters(일반 5·보스 1) · waves(20웨이브 구성)
  core/     GameSession(경제·합성·승패) · Battle(이동·공격 계산) · random   ← Phaser 비의존
  scenes/   PreloadScene · GameScene(입력 → 세션, 전투 알림 → 연출)
  ui/       MapView(맵·좌표 변환) · HeroView · MonsterView · EffectsView · SpriteAnimator
            TopBar · StatusBar · BottomPanel · ResultPanel …
public/assets/   sprites(캐릭터 시트) · fx(이펙트 시트) · background · ui
tools/sprites/   시트 생성기 (npm run assets): rig(뼈대) · heroes · monsters · fx · scenery
tests/           규칙·전투·에셋 규격 테스트와 자동 플레이 봇
```

- 규칙은 `core`, 표시는 `ui`에만 둔다. `Battle`은 `BattleEvent`로 알리기만 하고 화면을 알지 못한다.
- 전투는 1000×1000 고정 좌표와 1/30초 고정 간격으로 계산한다. 화면 크기나 프레임이 난이도에 영향을 주지 않는다.
- 공격 흐름: `attack`(동작 시작) → `windup`초 → `release`(타격·발사) → 투사체 이동 → `impact`·`hit`(피해).
  `SpriteAnimator`가 타격 프레임을 `release` 시점에 맞추므로 `windup`을 바꿔도 모션과 피해가 어긋나지 않는다.
- 이미지는 매 프레임 새로 만들지 않는다. 시트의 칸만 바꾸고, 정적 도형은 `theme.ts`의 `bake()`로 한 번만 텍스처화하며, 몬스터·이펙트 스프라이트는 재사용한다.

## 이미지 교체

같은 규격의 파일을 같은 이름으로 덮어쓰면 코드 수정 없이 바뀐다. (`npm run assets`를 다시 실행하면 생성본으로 되돌아가므로 주의)

| 파일 | 규격 | 칸 순서 (왼쪽 위부터) |
| --- | --- | --- |
| `sprites/<영웅>.webp` 8장 | 2048×768, 256px 칸, 8열 3행 | 대기 6 · 공격 10 · 피격 2 · 퇴장 6 |
| `sprites/<몬스터>.webp` 5장 | 2048×768, 256px 칸, 8열 3행 | 이동 8 · 대기 4 · 공격 6 · 피격 2 · 사망 4 |
| `sprites/demonlord.webp` | 3072×1152, 384px 칸, 8열 3행 | 위와 같음 |
| `fx/effects.webp` | 1536×1920, 192px 칸, 8열 10행 | 검격 · 폭발 · 마법 · 얼음 · 신성 · 화염 · 타격 · 치명타 · 투사체 · 보조 |
| `background/map.webp` | 1080×1080 투명 | 길과 배치 광장. `battlefield.ts`의 좌표와 맞아야 한다 |

- 투명 배경, 오른쪽을 바라보는 자세, 발끝은 칸의 가로 중앙·아래에서 24px 위.
- 타격 프레임(0부터): 영웅 공격 5번(암살자는 3·6번), 몬스터 공격 3번. 다르게 그리면 `animations.ts`의 `strikes`를 바꾼다.
- 칸 수나 순서를 바꾸려면 `animations.ts`의 클립 표를 함께 고친다.

## 현재 규칙

- 소환 20골드. 확률: 일반 72% · 희귀 22% · 영웅 5% · 전설 1%
- 같은 영웅 3명 합성 → 다음 등급의 랜덤 영웅. 전설은 합성 불가
- 20웨이브, 5웨이브마다 보스. 최종 보스를 처치하면 승리, 왕국 HP가 0이 되거나 최종 보스가 성문을 공격하면 패배
- 몬스터는 성문 앞에 멈춰 공격한다. 공격 동작이 끝나기 전에 쓰러뜨리면 피해를 막을 수 있다
- 영웅은 HP가 없다. 왕국이 공격받으면 움찔하고, 판매·합성·패배 때 퇴장한다
- 골드: 초당 5(임시) + 처치 + 보스 특별 보상 + 웨이브 클리어 보상
- 성기사: 전체 공격력 +12%, 왕국 피해 -10% (중첩, 상한 48%·50%)

## 미구현

자동 소환, 전투 성장·영구 성장, 저장, 사운드, 영웅 위치 이동, 일시정지, 플레이어 스킬
