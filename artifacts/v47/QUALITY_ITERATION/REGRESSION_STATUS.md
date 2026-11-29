# 검사 결과

실행 코드: 6912ed3. 2026-11-29.

- 독립 브라우저 검수: 최종 90/100. ROUND4_REVIEW.md에 실제 클릭 경로·화면 측정·배점과 한계 기록.
- 최신 6912ed3 전체 npm run check: 종료 코드 0 확인(session53333). 직전 2395565 검사도 종료 코드 0이었다.
- 최신 수정의 집중 검사: 걷기·인쇄 작업·시나리오 진입 35건 통과. 이후 첫 화면 걷기 버튼의 진입·걷기 검사 30건 통과.
- 최종 npm run build:v33: 종료 코드 0, 595개 파일 빌드. 정적 무결성·UI lint·대사 문체 검사도 통과.
- 학습·시험 검사: 6건 통과.
- 주변 대화 검사: 9건 통과. 실제 말풍선 화면 확인과는 구분한다.
- v33-ending-route-matrix: 종료 코드 0. UVAROV, BELINSKY, HERZEN, KHOMYAKOV, DOSTOEVSKY_PETRASHEVSKY의 125개 상태 경로 검사. 브라우저 완주 횟수가 아니다.

추가로 실행한 v33-rpg-core-test는 16건 통과·25건 실패다. 별도 디렉터리의 이전 master c7f7a3a에서도 같은 25개 검사와 같은 오류·기댓값·실젯값을 확인했다. 인물 수, 예전 좌표와 지도, 초상화·출처 형식을 전제로 하는 기존 검사가 남아 있다. 새 회귀로 확인되지는 않았지만 통과했다고 보고하지 않는다.

원본 실행 로그는 임시 디렉터리의 quality-round4-check.log, quality-final-build.log, quality-endings.log, quality-core.log, quality-core-baseline.log에서 확인했다. 임시 로그는 제출물에 대량으로 포함하지 않는다.
