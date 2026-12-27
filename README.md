# 군림 전사

제작자: 손준호 (예전 이름: 빵야 특공대)

아이가 쓴 '총 게임 제작 계획서'로 만든 브라우저 게임입니다. `index.html`을 더블클릭하면 실행됩니다. (글꼴만 인터넷에서 받아 오고, 인터넷이 없으면 기본 글꼴로 나옵니다.)

웹에서 하기: https://ttillaume.github.io/gunrim-jeonsa/ (휴대폰과 PC에 앱으로 설치할 수 있습니다)

한 판은 **장비 고르기 → 3분 버티기 → 보스전 → 코인 → 상자 열기** 순서입니다.

| 고치고 싶은 것 | 파일 |
| --- | --- |
| 총 세기, 상자 확률, 난이도, 로봇 체력, 레벨업 카드 | `src/data.js` |
| 맵 이름, 색, 지형 | `src/maps.js` |
| 캐릭터, 로봇, 총 그림 | `src/art.js` |
| 아이가 스케치북에 그린 총 23자루의 선 | `src/drawings.js` |
| 총소리와 음악 | `src/audio.js` |
| 로봇 등장 순서, 보스 행동 등 규칙 | `src/world.js` |
| 칼 모드 (숫자는 `src/data.js`의 `G.BLADES`) | `src/blade.js` |
| 총 만들기 재료와 필요한 개수 | `src/data.js`의 `G.PART_DROP`, `G.RECIPES` |
| 깔끔하게 다시 그린 총 | `src/guns.js` |
| 1:1 대결 규칙과 AI 봇 (숫자는 `src/data.js`의 `G.DUEL`) | `src/duel.js` |
| 화면 그리기 / 메뉴와 조작 | `src/render.js` / `src/main.js` |

새 버전을 올릴 때는 `src/data.js`의 `G.VERSION`과 `version.json`을 같은 숫자로 올립니다. 게임이 켜질 때 이 숫자를 비교해서 저절로 업데이트합니다.

숫자를 바꾼 뒤에는 검사합니다.

```
node test/sim.test.js                        # 규칙 검사
node test/sim.test.js bot 10 pistol easy     # 봇이 10판을 해서 승률 측정
```
