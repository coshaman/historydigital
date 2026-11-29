// Small, authored exchanges between residents who are physically together.
// This is staged street life, not a source quotation or a claim about a real person.
export const ambientConversations = [
  { mapIds: ['printshop'], requiredWorldFlag: 'V47_A04_WAGES_PAID', speakers: [
    { hostId: 'print_apprentice_stepan', lineKo: '오늘은 빵 사서 갈게요. 집에서 기다리거든요.', mood: 'relieved' },
    { hostId: 'printer_ekaterina', lineKo: '돈은 안주머니에 넣어. 먹 묻히지 말고.', mood: 'warm' },
  ] },
  { mapIds: ['printshop'], requiredPrintDecision: 'V47_PRINT_SHARE_WORKER_COPY', speakers: [
    { hostId: 'print_apprentice_stepan', lineKo: '이 장은 제가 찍은 거예요. 끝 줄도 안 번졌지요?', mood: 'pleased' },
    { hostId: 'editor_sofia', lineKo: '잘 나왔네. 접지 말고 판지 사이에 넣어 가.', mood: 'warm' },
  ] },
  { mapIds: ['inn-interior', 'bookshop-interior'], requiredWorldFlag: 'V47_A02_PARTIAL_REFUND', speakers: [
    { hostId: 'seamstress_anna', lineKo: '돌려주신 돈은 받았어요. 책 나오면 소식은 주세요.', mood: 'steady' },
    { hostId: 'bookseller_lev', lineKo: '그래요. 다음엔 두 번 걸음 하지 않게 사람을 보낼 테니.', mood: 'calm' },
  ] },
  { mapIds: ['market-quay'], speakers: [
    { hostId: 'market_nadezhda', lineKo: '로만이 수레를 빼면 다시 물건을 펴겠어요.', mood: 'focused' },
    { hostId: 'porter_gavrila', lineKo: '그럼 자루부터 이쪽으로 옮깁시다.', mood: 'helpful' },
  ] },
  { mapIds: ['market-quay'], speakers: [
    { hostId: 'fishseller_klavdiya', lineKo: '얼음이 녹기 전에 한 바구니는 팔아야겠네.', mood: 'tired' },
    { hostId: 'street_vendor_matryona', lineKo: '그럼 큰길 쪽에 자리를 조금 내줄게.', mood: 'kind' },
  ] },
  { mapIds: ['market-quay', 'nevsky'], speakers: [
    { hostId: 'carter_roman', lineKo: '이 바퀴부터 고정해야 해. 또 덜컹거리면 짐이 쏟아져.', mood: 'focused' },
    { hostId: 'courier_pavel', lineKo: '못 하나 남았소. 여기 받으시오.', mood: 'helpful' },
  ] },
  { mapIds: ['printshop'], speakers: [
    { hostId: 'printer_ekaterina', lineKo: '그 줄은 활자가 자꾸 들떠. 잉크를 덜 묻혀 봐.', mood: 'focused' },
    { hostId: 'print_apprentice_stepan', lineKo: '이제야 맞네요. 한 장 더 찍어 볼게요.', mood: 'pleased' },
  ] },
  { mapIds: ['printshop'], speakers: [
    { hostId: 'editor_sofia', lineKo: '마감 전에 차라도 한 잔 마셔요.', mood: 'warm' },
    { hostId: 'typesetter_nikita', lineKo: '한 줄만 더 맞추고요. 식기 전에 받겠습니다.', mood: 'tired' },
  ] },
  { mapIds: ['courtyard', 'communal-room'], speakers: [
    { hostId: 'laundress_mariya', lineKo: '우물은 내가 먼저 썼으니 다음은 타티야나 차례예요.', mood: 'calm' },
    { hostId: 'lodging_tatyana', lineKo: '알겠어요. 물동이만 문가에 둘게요.', mood: 'calm' },
  ] },
  { mapIds: ['courtyard'], speakers: [
    { hostId: 'yardkeeper_semyon', lineKo: '문턱에 물 쏟지 마시오. 밤새 얼겠소.', mood: 'guarded' },
    { hostId: 'housemaid_olga', lineKo: '걸레로 닦을게요. 아침엔 괜찮을 거예요.', mood: 'steady' },
  ] },
  { mapIds: ['courtyard'], speakers: [
    { hostId: 'seamstress_anna', lineKo: '언니, 그 숄은 널지 마. 장에 내놓으려고 꿰맨 거야.', mood: 'focused' },
    { hostId: 'laundress_mariya', lineKo: '팔리면 실부터 사. 내 실패도 다 비었어.', mood: 'calm' },
  ] },
  { mapIds: ['inn-interior'], speakers: [
    { hostId: 'innkeeper_irina', lineKo: '시치 식겠어요. 안쪽에 한 자리 남았어요.', mood: 'warm' },
    { hostId: 'lodging_tatyana', lineKo: '창가요? 신문 읽던 손님은 벌써 갔나 보네요.', mood: 'curious' },
  ] },
  { mapIds: ['police-station'], speakers: [
    { hostId: 'police_sergeant_ivan', lineKo: '교대 전에 약방부터 들러야겠소.', mood: 'tired' },
    { hostId: 'junior_guard_sergey', lineKo: '길 비면 제가 먼저 나가 보겠습니다.', mood: 'helpful' },
  ] },
  { mapIds: ['nevsky'], speakers: [
    { hostId: 'street_musician_ivan', lineKo: '이 곡은 다들 두 번째 절에서 걸음을 늦추더군.', mood: 'amused' },
    { hostId: 'bookseller_lev', lineKo: '첫 절이 짧아서 그렇겠지. 책도 첫 장이 중요하오.', mood: 'amused' },
  ] },
  { mapIds: ['bookshop-interior', 'bookshop-lane'], speakers: [
    { hostId: 'bookseller_lev', lineKo: '이 책은 빌려 가도 되오. 모서리만 접지 마시오.', mood: 'warm' },
    { hostId: 'teacher_lyubov', lineKo: '모서리는 지킬게요. 아이가 기다리고 있거든요.', mood: 'kind' },
  ] },
];
