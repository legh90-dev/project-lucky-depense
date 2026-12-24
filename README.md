# PROJECT LUCKY DEFENSE (임시명)

기사 알렌을 직접 조작하고 랜덤 영웅을 조합해 왕국을 지키는 모바일 세로형 액션 디펜스 RPG. Phaser 3 · TypeScript · Vite.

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
            growth(기사 능력치·경험치·레벨 보상)
  data/     heroes(지원 영웅 8종) · grades · monsters · waves · regions(지역별 몬스터·보스 구성)
            skills(기사 스킬 3종) · cards(강화 카드 13종) · bossPatterns(보스 패턴)
            modifiers(능력치 보정의 공통 형식) · equipment(장비 데이터 형식, 아직 기능 없음)
  core/     GameSession(한 판의 흐름·경제) · Battle(전투) · Knight(기사 이동·공격·스킬)
            bossAi(패턴 실행) · shapes(공격 범위 판정) · Profile(영구 성장) · RunState(이번 판 성장) · random
            ← 모두 Phaser 비의존
  scenes/   PreloadScene · GameScene(입력 → 세션, 전투 알림 → 연출)
  ui/       MapView(맵·좌표 변환) · HeroView · MonsterView · EffectsView · SpriteAnimator
            KnightView · DangerView(공격 범위) · Joystick · SkillButton · HeroPopup · CardPanel
            TopBar · StatusBar · BottomPanel · ResultPanel …
public/assets/   sprites(캐릭터 시트) · fx(이펙트 시트) · background · ui
tools/sprites/   시트 생성기 (npm run assets): rig(뼈대) · knight · icons · heroes · monsters · fx · scenery
tests/           규칙·전투·에셋 규격 테스트와 자동 플레이 봇
```

- 규칙은 `core`, 표시는 `ui`에만 둔다. `Battle`은 `BattleEvent`로 알리기만 하고 화면을 알지 못한다.
- 전투는 1000×1000 고정 좌표와 1/30초 고정 간격으로 계산한다. 화면 크기나 프레임이 난이도에 영향을 주지 않는다.
- 공격 흐름: `attack`(동작 시작) → `windup`초 → `release`(타격·발사) → 투사체 이동 → `impact`·`hit`(피해).
  `SpriteAnimator`가 타격 프레임을 `release` 시점에 맞추므로 `windup`을 바꿔도 모션과 피해가 어긋나지 않는다.
- 성장은 두 가지로 나뉜다. `ProfileState`(레벨·경험치·장비)는 재도전해도 이어지고 JSON으로 저장할 수 있다.
  `RunState`(강화 카드)는 한 판이 끝나면 사라진다. 디스크 저장은 아직 연결하지 않아 게임을 닫으면 레벨도 초기화된다.
- 카드·레벨 패시브·장비는 모두 `Modifiers` 하나로 합쳐진다. 새 성장 요소는 `Modifiers`를 내놓기만 하면 전투에 반영된다.
- 보스 공격의 예고 표시(`DangerView`)와 피해 판정(`Battle`)은 같은 `Shape`를 쓴다.
- 이미지는 매 프레임 새로 만들지 않는다. 시트의 칸만 바꾸고, 정적 도형은 `theme.ts`의 `bake()`로 한 번만 텍스처화하며, 몬스터·이펙트 스프라이트는 재사용한다.

## 이미지 교체

같은 규격의 파일을 같은 이름으로 덮어쓰면 코드 수정 없이 바뀐다. (`npm run assets`를 다시 실행하면 생성본으로 되돌아가므로 주의)

| 파일 | 규격 | 칸 순서 (왼쪽 위부터) |
| --- | --- | --- |
| `sprites/<영웅>.webp` 8장 | 2048×768, 256px 칸, 8열 3행 | 대기 6 · 공격 10 · 피격 2 · 퇴장 6 |
| `sprites/knight.webp` | 2048×1792, 256px 칸, 8열 7행 | 달리기 8 · 대기 6 · 공격 8 · 이동 공격 8 · 회전 베기 8 · 방패 4 · 피격 2 · 쓰러짐 6 · 승리 6 |
| `ui/icons.webp` | 1024×256, 128px 칸, 8열 2행 | 스킬 3 · 강화 카드 13 (`skills.ts`, `cards.ts`의 `icon`) |
| `sprites/<몬스터>.webp` 5장 | 2048×768, 256px 칸, 8열 3행 | 이동 8 · 대기 4 · 공격 6 · 피격 2 · 사망 4 |
| `sprites/demonlord.webp` | 3072×1152, 384px 칸, 8열 3행 | 위와 같음 |
| `fx/effects.webp` | 1536×2304, 192px 칸, 8열 12행 | 검격 · 폭발 · 마법 · 얼음 · 신성 · 화염 · 타격 · 치명타 · 투사체 · 보조 · 회전 베기 · 보호막 |
| `background/map.webp` | 1080×1080 투명 | 길과 배치 광장. `battlefield.ts`의 좌표와 맞아야 한다 |

- 투명 배경, 오른쪽을 바라보는 자세, 발끝은 칸의 가로 중앙·아래에서 24px 위.
- 타격 프레임(0부터): 영웅 공격 5번(암살자는 3·6번), 기사 공격 3번·회전 베기 2번, 몬스터 공격 3번. 다르게 그리면 `animations.ts`의 `strikes`를 바꾼다.
- 칸 수나 순서를 바꾸려면 `animations.ts`의 클립 표를 함께 고친다.

## 조작

- 전장 아무 곳이나 끌면 그 자리에 조이스틱이 나타나 알렌이 움직인다. 빈 곳을 짧게 누르면 그곳으로 걸어간다.
- 지원 영웅을 누르면 정보와 합성·판매 버튼이 뜬다. 스킬은 하단 버튼으로 쓴다.
- PC: 방향키·WASD로 이동, 1·2·3으로 스킬.

## 현재 규칙

- 기사 알렌: 사거리 안의 적을 자동 공격한다. 몬스터 곁에 있으면 몬스터가 멈춰서 공격한다. 쓰러지면 8초 뒤 성에서 돌아온다.
- 스킬: 수호의 방패(Lv.1, 5초간 피해 50% 감소) · 검기(Lv.10, 직선 200%) · 회전 베기(Lv.20, 원형 250%)
- 패시브: Lv.5 공격 속도 +15% · Lv.15 방어력 +40% · Lv.25 치명타 확률 +15%. 최고 Lv.30
- 웨이브를 끝낼 때마다 강화 카드 3장 중 1장 선택. 카드마다 최대 중첩이 있고, 재도전하면 초기화된다.
- 보스는 붉은 범위로 예고한 뒤 공격한다. 공격 직후의 빈틈에는 피해가 35% 더 들어간다. 지원 영웅도 범위에 들면 다치고, 체력이 0이 되면 7초간 기절한다.
- 소환 20골드. 확률: 일반 72% · 희귀 22% · 영웅 5% · 전설 1%. 같은 영웅 3명 합성 → 다음 등급의 랜덤 영웅
- 20웨이브, 5웨이브마다 보스. 최종 보스를 처치하면 승리, 왕국 HP가 0이 되거나 최종 보스가 성문을 공격하면 패배
- 골드: 초당 5(임시) + 처치 + 보스 특별 보상 + 웨이브 클리어 보상
- 성기사: 전체 영웅 공격력 +12%, 왕국 피해 -10% (중첩, 상한 48%·50%)

## 미구현

영구 저장, 장비(획득·장착·합성), 전직·각성, 월드 맵과 지역 추가, 사운드, 일시정지, 지원 영웅 위치 이동
