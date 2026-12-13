# 자동화 다이어리

달력 · 시간대별 타임라인 · to-do · 일기 · 사진을 한곳에서 관리하는 개인용 웹 다이어리.

**바로 열기:** https://sujin-park-user.github.io/diary/

- **앱으로 설치:** 휴대폰에서 위 주소를 열고 "홈 화면에 추가"(iPhone Safari: 공유 → 홈 화면에 추가 / Android Chrome: ⋮ → 앱 설치). 한 번 연 뒤에는 인터넷 없이도 열립니다.
- 기록은 그 브라우저 안(IndexedDB)에 저장됩니다. 다른 기기로 옮길 때는 메뉴의 "백업 내보내기 / 가져오기"를 쓰세요.
- 문서: [arch.md](arch.md) (설계), [checklist.md](checklist.md) (개발 체크리스트)

## 개발

```bash
cd diary
npm install
npm run dev          # 개발 서버
npm test             # 테스트
npm run build        # 웹 배포용 빌드 (dist/)
npm run build:file   # 더블클릭으로 여는 파일 하나 (../다이어리.html)
```

`main` 브랜치에 올리면 GitHub Actions가 테스트 → 빌드 → GitHub Pages 배포를 자동으로 합니다.
