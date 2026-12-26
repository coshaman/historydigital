// All dialogue below is original Korean dramatization, never a source quotation.
// A chapter on a scene indexes this edition. Side stories and all player variations are fiction.
export const chapterUrl = n => 'https://rvb.ru/dostoevski/01text/vol5/27-'+String(n).padStart(2,'0')+'.htm';
export const riverSources={
  crime:{author:'Ф. М. Достоевский',work:'Преступление и наказание',edition:'РВБ, Собрание сочинений в 15 томах, т. 5',type:'LITERARY_ADAPTATION',
    chapters:{2:'I.II',7:'I.VII',14:'II.VII',24:'IV.IV',30:'V.IV',33:'VI.II',39:'VI.VIII',41:'Эпилог II'}},
  errands:{type:'ORIGINAL_FICTION',setting:['nevsky','market-quay','bookshop-lane'],cast:'rpg/characters',places:'rpg/maps'},
};
const street='nevsky',market='market-quay',room='communal-room',sonya='sewing-room';
const option=(label,reply,flags={})=>({label,reply,flags});
const scene=(chapter,map,place,x,y,who,task,line,choices,extra={})=>({
  chapter,map,place,x,y,who,task,line,choices,source:chapter?'crime':'errands',...extra
});
export const riverStories={
  crime:{title:'죄와 벌',lead:'literary_raskolnikov',intro:'센나야 광장 근처의 술집. 다 해진 제복을 걸친 사내가 빈 잔을 들고 내 자리로 온다.',steps:[
    scene(2,'raskolnikov-tavern','지하 술집',17,10,'마르멜라도프','마르멜라도프와 합석하기','실례하오. 학생이신가? 내 딸도 저만할 적엔 곧잘 책을 읽었소. 내가 지리도 좀 가르쳤지. 페르시아에서 그만두었지만.',
      [option('왜 하필 페르시아에서요?', '책이 없어졌소. 내다 팔았거든. 그 애가 번 돈으로 술까지 마시고서, 나는 아직도 그 애 아버지요.',{daughter:true}),option('댁이 어딥니까? 제가 모셔다 드리죠.', '코젤의 집이오. 층계만 좀 부축해 주시오. 아내 얼굴을 보기가 영 무서워서 그래.')],{sprite:'literary_marmeladov',approach:true}),
    scene(2,room,'코젤의 셋집',18,8,'카테리나 이바노브나','마르멜라도프를 방까지 부축하기','주머니 좀 뒤져 봐요. 동전 한 닢이라도 있나. 폴랴, 저 애 발 좀 덮어 주렴. 손님이 계시잖니.',
      [option('창턱에 잔돈을 놓고 물러난다.', '계단을 반쯤 내려와서야 어제 저녁부터 아무것도 먹지 못한 것이 생각났다.',{gift:true}),option('아이에게 남은 돈을 쥐여 준다.', '아이는 돈을 쥔 손으로 내 소매를 잡았다. 이름이라도 일러 달라고 했다.',{child:true})],{sprite:'landlady_polina',companion:'literary_marmeladov'}),
    scene(7,street,'전당포 앞',22,9,'라스콜리니코프','전당포 계단 오르기','몇 번이나 세어 본 층계인데 오늘은 한 층이 더 있는 듯하다. 문 안쪽에서 귀를 대고 듣는 기척이 난다.',
      [option('한 번 더 초인종을 당긴다.', '알료나 이바노브나가 문을 열었다. 그날 저녁 나는 노파를 죽였다. 뜻밖에 돌아온 동생 리자베타까지도.')]),
    scene(7,'courtyard','전당포 안뜰',19,13,'문지기','안뜰 건너편의 대문으로 빠져나가기','이보시오, 방금 누가 층계를 뛰어 내려오지 않았수?',
      [option('고개를 숙인 채 지나간다.', '골목에 들어선 뒤에도 한참을 걸었다. 뛰기 시작하면 아무래도 소리를 지를 것 같았다.',{fear:true}),option('돌아보며 얼굴을 익혀 둔다.', '저 사람이 내 얼굴도 보았을까. 내일 저 문으로 다시 가 보면 알 수 있지 않을까.',{watched:true})],{pursuer:'yardkeeper_semyon',sprite:'porter_gavrila'}),
    scene(14,street,'마차가 멈춘 거리',8,11,'마부','사람들이 모인 마차 곁으로 가기','저 양반이 말발굽 밑으로 곧장 걸어 들어오더라니까요! 누구 이 양반 아는 분 없소?',
      [option('마르멜라도프요. 집이 바로 옆입니다.', '집에 옮기고 얼마 지나지 않아 그는 소냐의 품에서 숨졌다. 나는 어머니가 부쳐 주신 돈을 장례에 쓰라고 내놓았다.',{funeral:true})],{sprite:'coachman_timofey'}),
    scene(24,sonya,'운하의 초록빛 집',16,9,'소냐','소냐에게 낡은 복음서에 관해 묻기','그 책은 리자베타가 갖다 줬어요. 가끔 여기 와서 저하고 같이 읽었어요. 왜 그렇게 놀라세요?',
      [option('나사로가 살아나는 대목을 읽어 줘요.', '지금요? …그럼 저쪽을 좀 보세요. 남 앞에서 읽으려면 자꾸 목이 메어서요.',{read:true}),option('그 사람하고 무슨 이야길 했소?', '서로 속에 있는 말을 했지요. 그 사람은 제가 말을 마칠 때까지 기다려 줬어요.',{friend:true})],{sprite:'reader_darya'}),
    scene(30,sonya,'소냐의 방',6,12,'소냐','소냐 곁에 앉아 리자베타의 죽음을 털어놓기','어제 가실 때 그러셨잖아요. 오늘은 누가 리자베타를 죽였는지 일러 주시겠다고. 어째서 제 손을 그렇게 꼭 붙드세요?',
      [option('그 사람은 지금 당신 앞에 있소.', '세상에… 그 긴 동안을 어떻게 혼자서 견디셨어요?',{confided:true}),option('내가 감히 그럴 수 있는 인간인지 알고 싶었소.', '그래서요? 그걸 알아보시겠다고 그 착한 사람을… 로쟈, 이젠 어디로 가시려고요?',{pride:true})],{sprite:'reader_darya'}),
    scene(33,room,'다락방',18,11,'포르피리','찾아온 예심판사와 마주 앉기','내가 문을 두드렸는데도 모르시더군요. 문을 잠그는 버릇은 아주 버리셨나 봅니다. 자, 이제 그만 자수하시지요.',
      [option('그렇다면 왜 나를 잡아가지 않습니까?', '내가 선생이라면 그 이틀을 소중히 쓰겠소. 나한테 끌려오는 꼴은 면할 수 있잖소.',{delay:true}),option('내가 달아나면 어쩌시려고?', '누구하고 무슨 이야기를 하며 사시려고요? 선생은 벌써 내게 두 번이나 찾아오셨잖소.')],{sprite:'senior_clerk_konstantin',approach:true}),
    scene(39,market,'센나야 광장',18,13,'라스콜리니코프','광장 한복판으로 걸어가기','사방에서 떠드는 소리가 한꺼번에 들려왔다. 소냐가 일러 준 말이 그제야 생각났다.',
      [option('무릎을 꿇고 땅에 입을 맞춘다.', '등 뒤에서 누군가 웃었다. 고개를 들자 저편의 나무 가판대 뒤로 소냐의 어깨가 보였다.',{kneel:true}),option('군중 속에서 소냐를 찾는다.', '사람들이 비켜선 사이로 초록색 숄이 보였다가 이내 사라졌다.')]),
    scene(39,'police-station','경찰서',7,4,'일리야 페트로비치','경찰서 책상 앞으로 돌아가기','또 오셨군요. 뭘 두고 가셨습니까? 안색이 영… 물 한 잔 드릴까?',
      [option('내가 알료나와 리자베타를 죽였습니다.', '그는 입을 벌린 채 나를 보았다. 나는 처음부터 다시 한 마디씩 또렷이 말했다.')],{sprite:'police_sergeant_ivan'}),
    scene(41,market,'시베리아 강가',23,15,'소냐','강가에서 기다리는 소냐에게 가기','며칠 몸살이 나서 못 왔어요. 편지를 받으셨어요? 연필이 짧아서 글씨가 엉망이었을 텐데.',
      [option('주머니에서 접힌 편지를 꺼낸다.', '접힌 자리가 다 닳았네요. 그렇게 여러 번 읽으실 줄 알았으면 한 장 더 쓸걸.',{letter:true}),option('말없이 소냐의 손을 잡는다.', '두 사람은 한참 그대로 앉아 있었다. 강 건너에서 노랫소리가 들려왔다.')],{sprite:'reader_darya'})
  ]},
  purse:{title:'도망친 심부름꾼',lead:'courier_pavel',intro:'장터에서 품삯 봉투를 들고 달아난 소년을 붙잡아야 한다.',steps:[
    scene(0,market,'강변 장터',21,12,'가브릴라','짐꾼의 말을 듣기','파벨! 저 애 좀 붙잡아. 오늘 일곱 명이 받을 돈이 죄 저 봉투에 들었어.',
      [option('어느 쪽이야?', '생선 좌판 쪽으로 꺾었어. 물가에선 발 조심하고!')],{sprite:'porter_gavrila',approach:true}),
    scene(0,market,'생선 좌판',8,13,'스테판','달아나는 스테판을 따라잡기','아버지 삯은 또 빼먹었어요. 지난 목요일도 일하셨단 말이에요. 봉투를 돌려주면 또 모른 척할걸요.',
      [option('내가 같이 따져 줄게.', '그럼 제 손으로 가져다 드릴래요.',{escort:true}),option('우선 봉투부터 이리 내.', '…여기요. 아버지한텐 제가 훔쳤다고 하지 마세요.',{bag:true})],{sprite:'print_apprentice_stepan',flee:true}),
    scene(0,market,'부두 창고',24,10,'표트르','창고지기에게 품삯 봉투 돌려주기','목요일? 그날은 두 번째 배가 밤에야 닿았지. 야간 하역은 장부가 따로 있어.',
      [option('야간 장부도 가져와요.', '아, 여기 있군. 일곱 명이 아니라 여덟이었어. 자네도 심부름삯 받아 가게.',{pay:18,trust:1}),option('봉투를 건네고 돌아선다.', '수고했네. 이건 자네 몫일세.',{pay:24})],{sprite:'warehouse_pyotr'})
  ]},
  bread:{title:'화덕이 식기 전에',lead:'seamstress_anna',intro:'셋집에 가져갈 저녁거리를 구한다. 쓸 수 있는 돈은 열두 코페이카.',steps:[
    scene(0,street,'빵집 앞',21,12,'표도르','빵집에서 저녁거리 사기','어제 구운 검은빵은 넷, 갓 나온 건 열둘이야. 안나, 자넨 늘 제일 싼 것만 찾더구먼.',
      [option('굳은 걸 두 덩이 주세요.', '물에 적셔서 화덕에 잠깐만 둬. 말랑해질 테니.',{bread:2,cost:8}),option('오늘은 따뜻한 걸로요.', '자, 치맛자락에 싸 가. 손 데지 말고.',{bread:1,cost:12})],{sprite:'baker_fyodor'}),
    scene(0,street,'셋집 골목',6,15,'올가','올가와 저녁 나누기','아직 따뜻하네. 난 윗집에서 먹었어. 정말이야.',
      [option('반씩 나눠 먹자.', '…그럼 난 귀퉁이 좀 줘. 거기가 제일 좋더라.',{trust:1,share:true}),option('내일 아침까지 아껴 두자.', '찬장 맨 위에 넣어 둬. 쥐가 들끓거든.',{keep:true})],{sprite:'housemaid_olga'})
  ]},
  press:{title:'없어진 활자',lead:'typesetter_nikita',intro:'인쇄소의 대문자 활자가 사라졌다. 마지막으로 일한 견습공을 찾아간다.',steps:[
    scene(0,street,'인쇄소 뒷길',19,14,'스테판','견습공에게 어디서 활자를 잃었는지 묻기','맹세코 팔아먹지 않았어요. 묵직해서 내려놨는데, 마부가 오고서부터 보이질 않아요.',
      [option('마차가 선 자리를 짚어 봐.', '가로등 앞이요. 바퀴가 지나갈 때 깨지는 소리가 났어요.')],{sprite:'print_apprentice_stepan'}),
    scene(0,street,'마차 길',9,10,'니키타','가로등 옆에서 납활자 찾기','수레바퀴 자국에 검은 쇳조각이 박혀 있다. 모서리에 잉크가 묻었다.',
      [option('소매로 닦아 본다.', '거꾸로 새긴 Я. 한 귀가 조금 나갔다.',{type:true})],{search:true}),
    scene(0,street,'인쇄소 문',22,9,'예카테리나','예카테리나에게 활자 건네기','마침 첫 줄에 필요한 글자야. 일그러진 채로 찍으면 아침에 주인이 누구부터 부를지 알지?',
      [option('내가 남아서 다시 주조하지.', '그럼 불부터 지필게. 밤참은 내가 사지.',{pay:9,trust:1}),option('제목을 작은 글씨로 다시 짜자.', '마침 안쪽에 작은 활자가 한 벌 남았어. 얼른 가져와.',{pay:14})],{sprite:'printer_ekaterina'})
  ]},
  tune:{title:'다리 위의 바이올린',lead:'student_vasily',intro:'순경을 따돌리고 악사의 악기를 돌려준다.',steps:[
    scene(0,street,'다리 들머리',8,11,'이반','거리 악사의 부탁 듣기','순경이 저 악기를 또 가져가면 이번엔 못 찾아. 학생 양반, 저기 모퉁이까지만 대신 들고 가 주오.',
      [option('외투로 감싸서 가져가죠.', '저쪽 서점 앞에서 봅시다. 들키면 이쪽으로 돌아와요.',{violin:true})],{sprite:'street_musician_ivan',approach:true}),
    scene(0,street,'서점 앞',25,16,'이반','순경을 피해 이반에게 악기 전하기','현이 풀어졌구려. 활 좀 잡아 봐요. 어린 딸이 아침마다 이걸 해 주곤 했는데.',
      [option('따뜻한 데서 켜세요.', '여관 주인이 오늘 하루 묵어도 좋다더군. 학생도 같이 갑시다.',{trust:1}),option('한 곡 켜 주시겠어요?', '모자 좀 돌려 주겠소? 얼마가 나오든 절반은 당신 몫이오.',{pay:11})],{sprite:'street_musician_ivan',pursuer:'junior_guard_sergey'})
  ]}
};
