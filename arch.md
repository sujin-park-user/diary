# 자동화 다이어리 — 아키텍처 (arch.md)

> 기준 문서: 자동화 다이어리 PRD (2026-12-13)
> 범위: 첫 버전(웹앱). 로그인·결제·서버 없음. 다음 버전(앱 전환)을 고려한 구조.

---

## 1. 한눈에 보기

- 브라우저 하나로 동작하는 **단일 페이지 웹앱(SPA)**. 서버가 없습니다.
- 모든 데이터(일정, to-do, 일기, 사진)는 **브라우저 IndexedDB**에 저장합니다.
- 반복 일정은 날짜마다 복사하지 않고, **"반복 규칙 + 그날만 바꾼 내용"**을 합쳐서 타임라인을 그립니다.
- 다음 버전에서 PWA나 Capacitor로 감싸 휴대폰 앱으로 바꿀 수 있도록 화면과 저장소를 분리합니다.

```
┌──────────────────────── 브라우저 ────────────────────────┐
│                                                           │
│  화면 (React)                                             │
│   ├─ 달력 홈  ── 반복 일정 창(모달)                        │
│   └─ 날짜 화면 (사진 · 타임라인 · to-do · 일기)            │
│          │                                                │
│          ▼                                                │
│  도메인 로직 (순수 TypeScript)                             │
│   ├─ timeline: 반복 규칙 + 그날 변경 + 내 일정 → 하루 일정 │
│   ├─ photo: 사진 줄이기 · 썸네일 만들기                    │
│   └─ backup: 내보내기 / 가져오기                           │
│          │                                                │
│          ▼                                                │
│  저장소 (Dexie → IndexedDB)                                │
│   days · events · todos · templates · overrides · photos  │
└───────────────────────────────────────────────────────────┘
```

---

## 2. 기술 스택

| 영역 | 선택 | 이유 |
| --- | --- | --- |
| 빌드 | Vite | 설정이 적고 빠름, PWA 플러그인 있음 |
| 언어 | TypeScript | 날짜·시간 계산 실수를 타입으로 줄임 |
| 화면 | React 18 | 컴포넌트 단위로 화면을 나누기 쉬움, 앱 전환(Capacitor) 쉬움 |
| 라우팅 | React Router | 달력 / 날짜 화면 주소 분리 (뒤로 가기 지원) |
| 저장소 | Dexie (IndexedDB 래퍼) | 사진 Blob 저장 가능, 용량 큼, `useLiveQuery`로 화면 자동 갱신 |
| 날짜 | date-fns | 가볍고 함수 단위로 사용 |
| 드래그 | Pointer Events 직접 구현 | 터치·마우스를 한 코드로 처리, 길게 누르기·30분 맞춤 제어 |
| 스타일 | CSS Modules + CSS 변수 | 파스텔 색·둥근 모서리 같은 디자인 토큰을 한곳에서 관리 |
| 테스트 | Vitest (+ fake-indexeddb) | 반복 일정 계산 등 핵심 로직 검증 |

---

## 3. 폴더 구조

```
src/
├─ main.tsx                 앱 시작, 라우터 설정
├─ routes/
│  ├─ CalendarPage.tsx      달력 홈 (/ , /:year/:month)
│  └─ DayPage.tsx           날짜 화면 (/day/:date)
├─ components/
│  ├─ calendar/
│  │  ├─ MonthGrid.tsx      월 달력 (날짜 칸 = 사진 썸네일 또는 빈칸)
│  │  ├─ DayCell.tsx
│  │  └─ MonthHeader.tsx    연·월 이동, 오늘, 반복 일정 버튼, 메뉴
│  ├─ todo/
│  │  └─ TodoList.tsx       월별·일별 공용 to-do 목록
│  ├─ day/
│  │  ├─ PhotoStrip.tsx     상단 작은 사진 + 추가 버튼 + 크게 보기
│  │  ├─ Timeline.tsx       07:00~24:00 타임라인
│  │  ├─ TimelineItem.tsx   일정 블록 (길게 눌러 끌기)
│  │  └─ DiaryBox.tsx       일기 칸 (자동 저장)
│  └─ repeat/
│     └─ RepeatModal.tsx    반복 일정 등록·수정·삭제
├─ domain/
│  ├─ types.ts              데이터 타입
│  ├─ time.ts               시간 ↔ 분 변환, 30분 맞춤, 범위 검사
│  ├─ timeline.ts           하루 타임라인 계산 (핵심 로직)
│  ├─ repeat.ts             반복 규칙 버전 관리
│  ├─ photo.ts              사진 줄이기·썸네일
│  └─ backup.ts             JSON 내보내기·가져오기
├─ db/
│  ├─ db.ts                 Dexie 스키마
│  └─ repo.ts               저장·조회 함수 (화면은 이 함수만 사용)
├─ hooks/
│  ├─ useDay.ts             날짜 하나의 모든 데이터 + 계산된 타임라인
│  ├─ useMonth.ts           한 달 사진 썸네일 + 월별 to-do
│  └─ useDragToMove.ts      길게 눌러 끌기
└─ styles/
   └─ tokens.css            색·모서리·글꼴 변수
```

규칙: **화면(components, routes)은 `db`를 직접 부르지 않고 `repo`와 `hooks`만 씁니다.** 다음 버전에서 저장소를 바꿔도 화면은 그대로 둘 수 있습니다.

---

## 4. 화면과 주소

| 주소 | 화면 | 주요 내용 |
| --- | --- | --- |
| `/` | 달력 홈 | 이번 달로 이동 |
| `/:year/:month` | 달력 홈 | 날짜 칸 = 사진 썸네일(없으면 빈칸), 월별 to-do, 반복 일정 버튼, 메뉴(백업) |
| `/day/:date` (`YYYY-MM-DD`) | 날짜 화면 | 상단 사진(작게), 타임라인, 일별 to-do, 일기 |
| (모달) | 반복 일정 창 | 달력 홈에서 열림. 목록·추가·수정·삭제 |

- 연도 이동은 `/:year/:month` 주소만 바꾸면 되므로 지난 해 다이어리도 같은 화면으로 봅니다.
- 화면 크기: PC는 달력과 월별 to-do를 좌우로, 휴대폰(폭 768px 미만)은 위아래로 배치합니다.

---

## 5. 데이터 모델

시간은 모두 **자정부터 지난 분(分)** 정수로 저장합니다. 예: 09:30 → 570, 24:00 → 1440.
날짜는 `YYYY-MM-DD` 문자열로 저장합니다 (시간대 문제 방지).

```ts
// domain/types.ts
type DateKey = string;          // '2026-12-14'
type Minutes = number;          // 0~1440

interface Day {                 // 날짜 하나에 1개
  date: DateKey;                // PK
  diary: string;                // 일기
  updatedAt: number;
}

interface Photo {
  id: string;                   // PK (uuid)
  date: DateKey;                // index
  blob: Blob;                   // 긴 변 1600px JPEG
  thumb: Blob;                  // 긴 변 240px JPEG (달력 칸·상단 띠용)
  createdAt: number;
}

interface TimelineEvent {       // 직접 넣은 일정
  id: string;
  date: DateKey;                // index
  start: Minutes;
  end: Minutes;
  title: string;
}

interface Todo {
  id: string;
  scope: 'month' | 'day';
  key: string;                  // month: '2026-12', day: '2026-12-14'  (index: [scope+key])
  title: string;
  done: boolean;
  start?: Minutes;              // 타임라인에 배치하면 값이 생김 (일별만)
  end?: Minutes;
  order: number;
}

interface RepeatTemplate {      // 반복 일정 규칙 (버전 관리)
  id: string;
  seriesId: string;             // 같은 반복 일정의 버전들을 묶는 id
  weekdays: number[];           // 0=일 … 6=토
  start: Minutes;
  end: Minutes;
  title: string;
  validFrom: DateKey;           // 이 날부터 적용
  validTo?: DateKey;            // 이 날까지 적용 (없으면 계속)
}

interface RepeatOverride {      // 특정 날짜에서만 반복 일정을 바꾼 내용
  id: string;
  date: DateKey;                // index
  seriesId: string;             // 어떤 반복 일정인지  (index: [date+seriesId])
  action: 'move' | 'edit' | 'delete';
  start?: Minutes;
  end?: Minutes;
  title?: string;
}
```

### IndexedDB 스키마 (Dexie)

```ts
db.version(1).stores({
  days:      'date',
  photos:    'id, date',
  events:    'id, date',
  todos:     'id, [scope+key]',
  templates: 'id, seriesId, validFrom',
  overrides: 'id, date, [date+seriesId]',
});
```

---

## 6. 핵심 로직

### 6.1 하루 타임라인 계산 (`domain/timeline.ts`)

반복 일정은 날짜마다 복사하지 않습니다. 화면을 열 때 아래 세 가지를 합쳐 계산합니다.

```
하루 타임라인 =
    그날 적용되는 반복 규칙 (요일 일치 && validFrom ≤ 날짜 ≤ validTo)
  + 그날의 변경 내용으로 덮어쓰기 (move / edit / delete)
  + 직접 넣은 일정 (events)
  + 시간이 정해진 일별 to-do (todos.start 있음)
  → 07:00~24:00 범위로 자르고 시작 시간순 정렬
```

```ts
function buildTimeline(date, templates, overrides, events, todos): TimelineItem[]
// TimelineItem.kind = 'repeat' | 'event' | 'todo'  → 색 구분 (노랑 / 민트 / 분홍)
```

이 함수는 DB를 모르는 순수 함수라 테스트하기 쉽습니다.

### 6.2 반복 일정 수정 = 새 버전 만들기 (`domain/repeat.ts`)

PRD 규칙: "수정하면 오늘 이후 날짜에 반영, 지난 날짜 기록은 그대로".

- **등록:** `validFrom = 오늘`인 새 규칙을 저장합니다.
- **수정:** 기존 규칙의 `validTo = 어제`로 닫고, 바뀐 내용으로 `validFrom = 오늘`인 새 버전을 같은 `seriesId`로 저장합니다.
- **삭제:** 기존 규칙의 `validTo = 어제`로 닫기만 합니다.
- 그래서 지난 날짜를 열면 그때 규칙으로 계산되어 기록이 바뀌지 않습니다.
- 오늘 이전에 만든 그날만의 변경(`overrides`)은 `seriesId`로 연결되어 있어 그대로 유지됩니다.

### 6.3 일정 끌어서 옮기기 (`hooks/useDragToMove.ts`)

터치와 마우스를 **Pointer Events** 하나로 처리합니다.

1. `pointerdown` 후 **400ms 동안 크게 움직이지 않으면** 끌기 시작 (짧게 누르면 그냥 스크롤·선택)
2. 끄는 동안 세로 이동 거리 → 분으로 바꾸고 **30분 단위로 맞춤**
3. 길이는 그대로, 시작은 07:00 이상, 끝은 24:00 이하로 제한
4. 놓으면(`pointerup`) 저장
   - 반복 일정 → 그날의 `RepeatOverride { action: 'move' }` 저장 (원본 규칙은 그대로)
   - 내 일정 → `TimelineEvent`의 start/end 수정
   - to-do → `Todo`의 start/end 수정
5. 끄는 중에는 `touch-action: none`으로 화면 스크롤을 막고, 놓으면 다시 풉니다.

to-do 목록에서 타임라인으로 끌어 놓는 것도 같은 훅을 씁니다. 놓은 위치가 타임라인 밖이면 취소합니다.

### 6.4 사진 처리 (`domain/photo.ts`)

1. `<input type="file" accept="image/*" multiple>`로 선택 (휴대폰에서는 카메라·앨범이 열림)
2. `createImageBitmap`으로 읽은 뒤 canvas로 **긴 변 1600px** 본 사진과 **긴 변 240px** 썸네일을 만듦 (JPEG 품질 0.85)
3. 두 Blob을 `photos`에 저장
4. 화면에 보여줄 때는 `URL.createObjectURL`을 쓰고, 화면을 떠날 때 `revokeObjectURL`로 정리
5. 달력 칸에는 그날 첫 사진의 썸네일만 표시하고, 사진이 없으면 빈칸

### 6.5 저장 방식

- 일기: 입력이 멈추고 **0.8초 뒤 자동 저장** (저장 버튼 없음)
- to-do·일정: 바뀔 때마다 바로 저장
- 화면은 `useLiveQuery`로 DB 변화를 구독하므로 저장하면 바로 다시 그려짐

### 6.6 백업 (`domain/backup.ts`)

- **내보내기:** 모든 테이블을 JSON 하나로 묶고, 사진은 base64로 넣어 `diary-backup-YYYYMMDD.json`으로 다운로드
- **가져오기:** 파일을 읽어 버전 확인 → 기존 데이터 지우고 덮어쓰기 (덮어쓰기 전 확인 창)
- 앱 시작 시 `navigator.storage.persist()`를 요청해 브라우저가 데이터를 함부로 지우지 않도록 함

---

## 7. 디자인 토큰 (`styles/tokens.css`)

```css
:root {
  --bg: #FFF9F2;            /* 크림색 배경 */
  --card: #FFFFFF;
  --pink: #FAD4E0;          /* 할 일(to-do) 블록 */
  --mint: #CDEFE4;          /* 내 일정 블록, 완료 체크 */
  --lemon: #FFF1B8;         /* 반복 일정 블록, 월별 to-do 배경 */
  --text: #3A3532;
  --text-sub: #8A817A;
  --sun: #E2645A;           /* 일요일 */
  --sat: #4E8FD8;           /* 토요일 */
  --radius: 16px;
  --font-title: 'Gaegu', 'Jua', sans-serif;      /* 둥근 손글씨 느낌 */
  --font-body: 'Pretendard', system-ui, sans-serif;
}
```

---

## 8. 테스트와 완성 확인

| 대상 | 방법 |
| --- | --- |
| `buildTimeline` | 요일·기간·변경(move/edit/delete) 조합별 단위 테스트 |
| 반복 일정 수정 | 수정 후 지난 날짜는 이전 규칙, 오늘 이후는 새 규칙인지 확인 |
| 30분 맞춤·범위 제한 | `time.ts` 단위 테스트 (07:00 이전, 24:00 이후로 못 감) |
| 저장 유지 | fake-indexeddb로 저장 → 다시 열기 테스트 |
| 터치 이동·사진 첨부 | 휴대폰 실제 기기(크롬, 사파리)에서 직접 확인 |

PRD 완성 기준의 마지막 항목은 "사진을 첨부하면 날짜 화면 상단과 달력 칸에 보인다"입니다.

---

## 9. 다음 버전(앱)으로 가는 길

- **1단계 PWA:** `vite-plugin-pwa`로 홈 화면 설치·오프라인 동작 추가. 코드 변경 거의 없음
- **2단계 네이티브 앱:** Capacitor로 감싸 앱스토어 배포. 사진은 Capacitor Camera 플러그인으로 교체
- **동기화:** `db/repo.ts`만 서버 동기화 버전으로 바꾸면 화면 코드는 그대로 둘 수 있음
- **알림:** 앱 전환 후 반복 일정 시작 전 알림 검토

---

## 10. 정한 것과 열린 질문

정한 것 (PRD에 명시되지 않아 설계에서 정함):
- 일정을 길게 누르는 시간 400ms, 끌기는 30분 단위
- 사진 크기 1600px / 썸네일 240px
- 일기 자동 저장 0.8초

열린 질문:
- 같은 시간에 일정이 겹치면 나란히 보여줄지, 겹쳐 보여줄지
- 일정 끝을 끌어 길이를 바꾸는 기능을 첫 버전에 넣을지
