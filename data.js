/**
 * 앱의 모든 글과 그림·음성 경로를 한곳에 모은 파일입니다.
 * 앞으로 학교명, 설명, 약속, 교표, 배지, 만화, 미션을 바꿀 때 이 파일만 고치면 됩니다.
 *
 * [경로 규칙]
 * - 그림과 음성 경로는 맨 앞에 '/' 없이 상대 경로로 적어 주세요. 예: "assets/emblem.png"
 * - 생성형 AI로 만든 그림·만화·음성을 넣을 때는 isAiGenerated 를 true 로 바꾸세요.
 *   true 로 바꾸면 화면에 자동으로 표시 문구가 나타납니다.
 */

window.APP_DATA = {
  schoolName: "서울원광초등학교",
  appTitle: "AI·에듀테크 활용 약속",
  guidelineNotice:
    "서울특별시교육청 「AI·에듀테크 공교육 도입 및 활용 가이드라인」을 바탕으로 만들었습니다.",
  aiCreditText: "배지 그림: 생성형 AI로 제작",
  comicAiCreditText: "그림·목소리: 생성형 AI로 제작",

  // 배경 그림 (상대 경로 사용, 시작 화면에는 선명하게·다른 화면에는 연하게 깔림)
  backgroundImage: {
    src: "assets/retro_console_bg.jpg",
    creditText: "배경 그림: 생성형 AI로 제작",
    isAiGenerated: true,
  },

  // 교표 (첨부한 서울원광초등학교 교표, 분홍색 커서 제거 완료)
  emblem: {
    label: "교표",
    imageSrc: "assets/school_emblem.png",
    isAiGenerated: false,
  },

  // 다짐서 문구
  certificate: {
    windowTitle: "clear_certificate.exe",
    heading: "올클리어! AI·에듀테크 활용 다짐서",
    pledgeText:
      "나는 위 15가지 약속을 잘 기억하고, 스스로 생각하며 안전하고 정직하게 AI·에듀테크를 활용하겠습니다.",
    namePlaceholder: "이름을 써 주세요",
    signatureHint: "여기에 손가락이나 펜으로 서명해요",
    downloadFileName: "AI_에듀테크_활용_다짐서.png",
  },

  // 가치 순서대로 게임 팩 5개 (각 가치마다 만화 → 설명 → 미션 → 약속 → 배지)
  // comicPanels 나 mission 이 비어 있으면 자동으로 건너뛰고 설명부터 시작합니다.
  values: [
    {
      id: "agency",
      order: 1,
      name: "주도성",
      fileLabel: "01_주도성.game",
      color: "#BFE4FF", // 파스텔 스카이 (카드 제목 바용)
      keyColor: "#3BA8F6", // 배지 키컬러: 스카이 블루
      keyTextColor: "#1E1B2E",
      badge: {
        label: "주도성 배지",
        imageSrc: "assets/badge_01_agency.png",
        isAiGenerated: true,
      },
      comicPanels: [
        {
          imageSrc: "assets/comic_agency_1.jpg",
          audioSrc: "assets/comic_agency_1.wav",
          speaker: "민수",
          text: "태블릿에서 자료를 금방 찾았어!",
          bubblePos: "top-left",
          tail: "down-center",
          isAiGenerated: true,
        },
        {
          imageSrc: "assets/comic_agency_2.jpg",
          audioSrc: "assets/comic_agency_2.wav",
          speaker: "민수",
          text: "조금 이상하지만 그냥 적을까?",
          bubblePos: "top-left",
          tail: "down-center",
          isAiGenerated: true,
        },
        {
          imageSrc: "assets/comic_agency_3.jpg",
          audioSrc: "assets/comic_agency_3.wav",
          speaker: "선생님",
          text: "책으로 같이 다시 확인해 볼까?",
          bubblePos: "top-left-wide",
          tail: "right",
          isAiGenerated: true,
        },
        {
          imageSrc: "assets/comic_agency_4.jpg",
          audioSrc: "assets/comic_agency_4.wav",
          speaker: "민수",
          text: "책과 선생님께 확인하니 확실해!",
          bubblePos: "top-left",
          tail: "down-left",
          isAiGenerated: true,
        },
      ],
      descriptionTitle: "주도성",
      description: "AI는 돕는 도구이고, 생각하고 판단하는 주인은 나예요.",
      descriptionSource: "15쪽",
      mission: {
        type: "roleSwitch",
        tag: "미션",
        title: "내가 할 일과 디벗이 도울 일 나누기",
        situation:
          "디벗으로 '우리 동네 소개 포스터'를 만들려는데, 도우미 창이 무엇을 대신해 줄지 물어보고 있어요.",
        instruction:
          "할 일마다 스위치를 눌러 '내가 직접 할 일'과 '디벗의 도움을 받을 일'을 알맞게 나누세요.",
        screenTitle: "디벗 도우미 설정 창 · 우리 동네 소개 포스터",
        leftLabel: "🙋 내가 할 일",
        rightLabel: "🛠️ 디벗이 도울 일",
        items: [
          {
            id: "topic",
            emoji: "💭",
            text: "어떤 곳을 소개할지 주제 정하기",
            answer: "left",
          },
          {
            id: "map",
            emoji: "🗺️",
            text: "우리 동네 지도를 확대해 위치 찾기",
            answer: "right",
          },
          {
            id: "opinion",
            emoji: "✍️",
            text: "다녀온 느낌과 추천 이유 쓰기",
            answer: "left",
          },
          {
            id: "word",
            emoji: "🔊",
            text: "어려운 낱말의 뜻과 발음 들어 보기",
            answer: "right",
          },
          {
            id: "judge",
            emoji: "✅",
            text: "찾은 정보가 맞는지 최종 판단하기",
            answer: "left",
          },
        ],
        hint: "'찾고 보여 주는 일'은 디벗에 맡겨도 되지만, '스스로 생각하고 판단하는 일'은 꼭 내가 직접 해야 해요.",
        completeTitle: "미션 완료!",
        learned:
          "디벗은 나를 돕는 도구로 쓰고, 먼저 생각하고 책이나 선생님께 확인하며 판단하는 주인은 내가 되기로 했어요.",
        nextButtonLabel: "약속 보러 가기",
      },
      promises: [
        {
          text: "AI·에듀테크를 쓰기 전에 스스로 먼저 생각하는 시간을 갖겠습니다.",
          source: "활용 전·40쪽",
        },
        {
          text: "찾은 정보가 맞는지 책이나 선생님께 다시 확인하겠습니다.",
          source: "활용 중·40쪽",
        },
        {
          text: "학습 기록이 나의 성장 과정을 보여 주는지 확인하겠습니다.",
          source: "활용 후·41쪽",
        },
      ],
    },
    {
      id: "purpose",
      order: 2,
      name: "합목적성",
      fileLabel: "02_합목적성.game",
      color: "#FFF0A3", // 파스텔 레몬
      keyColor: "#FFD93D", // 배지 키컬러: 레몬 옐로우
      keyTextColor: "#1E1B2E",
      badge: {
        label: "합목적성 배지",
        imageSrc: "assets/badge_02_purpose.png",
        isAiGenerated: true,
      },
      comicPanels: [
        {
          imageSrc: "assets/comic_purpose_1.jpg",
          audioSrc: "assets/comic_purpose_1.wav",
          speaker: "민수",
          text: "과학 시간에 식물 자료를 찾아야지!",
          bubblePos: "top-left",
          tail: "down-center",
          isAiGenerated: true,
        },
        {
          imageSrc: "assets/comic_purpose_2.jpg",
          audioSrc: "assets/comic_purpose_2.wav",
          speaker: "민수",
          text: "우와, 재밌는 영상도 잠깐만 볼까?",
          bubblePos: "top-left",
          tail: "down-center",
          isAiGenerated: true,
        },
        {
          imageSrc: "assets/comic_purpose_3.jpg",
          audioSrc: "assets/comic_purpose_3.wav",
          speaker: "도윤",
          text: "지금은 식물 공부할 시간이야, 힘내!",
          bubblePos: "top-left-wide",
          tail: "right",
          isAiGenerated: true,
        },
        {
          imageSrc: "assets/comic_purpose_4.jpg",
          audioSrc: "assets/comic_purpose_4.wav",
          speaker: "민수",
          text: "맞아! 목표에 맞게 식물만 찾을래!",
          bubblePos: "top-left",
          tail: "down-left",
          isAiGenerated: true,
        },
      ],
      descriptionTitle: "합목적성",
      description: "기술 자체가 아니라 배움과 성장을 위해 알맞게 써요.",
      descriptionSource: "15쪽",
      mission: {
        type: "closeNotifications",
        icon: "🔔",
        tag: "미션",
        title: "공부와 상관없는 알림 닫기",
        situation: "수학 시간, 디벗으로 분수 문제를 풀고 있는데 알림이 여러 개 왔어요.",
        instruction: "지금 수학 공부와 상관없는 알림만 ✕ 버튼을 눌러 닫아요.",
        screenTitle: "수학 수업 중 · 디벗 알림 창",
        items: [
          {
            id: "math_q",
            emoji: "📐",
            text: "[수학클래스] 오늘 풀 분수 문제 3개가 도착했어요",
            shouldClose: false,
          },
          {
            id: "shorts",
            emoji: "🎬",
            text: "[추천영상] 방금 뜬 신기한 1분 과학 실험 쇼츠 보기",
            shouldClose: true,
          },
          {
            id: "notice",
            emoji: "📚",
            text: "[알림장] 수학 익힘책 32쪽 사진 올리기 안내",
            shouldClose: false,
          },
          {
            id: "game",
            emoji: "🎮",
            text: "[게임앱] 친구가 방과 후 같이 하자며 하트를 보냈어요",
            shouldClose: true,
          },
          {
            id: "book",
            emoji: "📖",
            text: "[독서앱] 이번 주 인기 그림책이 새로 올라왔어요",
            shouldClose: true,
          },
        ],
        hint: "공부나 책에 관한 알림이라도 '지금 수학 시간의 학습 목표'와 맞는지 한 번 더 확인해 봐요.",
        completeTitle: "미션 완료!",
        learned: "재미나 호기심보다 지금 수업의 학습 목표에 맞게 디벗을 사용하기로 했어요.",
        nextButtonLabel: "약속 보러 가기",
      },
      promises: [
        {
          text: "디벗과 AI·에듀테크는 수업 목적으로만 사용하겠습니다.",
          source: "활용 전·40쪽",
        },
        {
          text: "재미나 호기심보다 원래 학습 목표에 맞게 활용하겠습니다.",
          source: "활용 중·40쪽",
        },
        {
          text: "학습 목적 없이 무분별하게 사용하지 않겠습니다.",
          source: "활용 후·41쪽",
        },
      ],
    },
    {
      id: "inclusion",
      order: 3,
      name: "포용성",
      fileLabel: "03_포용성.game",
      color: "#FFC7DE", // 파스텔 핑크
      keyColor: "#FF6FA8", // 배지 키컬러: 베리 핑크
      keyTextColor: "#1E1B2E",
      badge: {
        label: "포용성 배지",
        imageSrc: "assets/badge_03_inclusion.png",
        isAiGenerated: true,
      },
      comicPanels: [
        {
          imageSrc: "assets/comic_inclusion_1.jpg",
          audioSrc: "assets/comic_inclusion_1.wav",
          speaker: "민수",
          text: "각자 태블릿으로 멋지게 만들어 보자!",
          bubblePos: "top-left",
          tail: "down-left",
          isAiGenerated: true,
        },
        {
          imageSrc: "assets/comic_inclusion_2.jpg",
          audioSrc: "assets/comic_inclusion_2.wav",
          speaker: "민수",
          text: "내 것만 빨리 끝내고 그냥 쉴까?",
          bubblePos: "top-left",
          tail: "down-left",
          isAiGenerated: true,
        },
        {
          imageSrc: "assets/comic_inclusion_3.jpg",
          audioSrc: "assets/comic_inclusion_3.wav",
          speaker: "하준",
          text: "어, 나는 어떻게 하는지 모르겠어...",
          bubblePos: "top-left-wide",
          tail: "right",
          isAiGenerated: true,
        },
        {
          imageSrc: "assets/comic_inclusion_4.jpg",
          audioSrc: "assets/comic_inclusion_4.wav",
          speaker: "민수",
          text: "괜찮아, 나랑 같이 하나씩 해 보자!",
          bubblePos: "top-left",
          tail: "down-left",
          isAiGenerated: true,
        },
      ],
      descriptionTitle: "포용성",
      description: "누구도 빠지지 않고 모두가 함께 배우고 참여해요.",
      descriptionSource: "15쪽",
      mission: {
        type: "rewriteMessage",
        icon: "💬",
        tag: "미션",
        title: "속상한 말을 친절한 말로 바꾸기",
        situation:
          '모둠 발표 자료를 만들다가, 내 입력 창에 "아직도 못 찾았어? 그냥 내가 다 할게."라고 적었어요.',
        instruction:
          "친구가 소외되지 않고 함께 배울 수 있는 말 카드를 눌러 입력 창의 문장을 고쳐 쓰세요.",
        screenTitle: "모둠 학습 채팅방",
        friendSpeaker: "하준",
        friendMessage: "어... 사진 넣는 버튼을 못 찾겠어 ㅠㅠ",
        draftSpeaker: "내가 보낼 말",
        draftMessage: "아직도 못 찾았어? 그냥 내가 다 할게.",
        items: [
          {
            id: "do_for",
            emoji: "⏩",
            text: '"시간 없으니까 오늘은 내가 대신 넣어 줄게."',
            isCorrect: false,
          },
          {
            id: "ask_teacher",
            emoji: "🙋",
            text: '"나는 내 것 해야 해서 선생님께 여쭤봐."',
            isCorrect: false,
          },
          {
            id: "read_manual",
            emoji: "🙄",
            text: '"설명서에 써 있으니까 그거 천천히 읽어 봐."',
            isCorrect: false,
          },
          {
            id: "together",
            emoji: "🤝",
            text: '"나도 아까 헷갈렸어! 왼쪽 위 버튼 같이 눌러 보자."',
            isCorrect: true,
          },
        ],
        hint: "대신 해 주거나 떠넘기는 말 말고, 친구와 '함께' 눌러 보며 배울 수 있는 말을 골라 봐요.",
        completeTitle: "미션 완료!",
        learned: "사용하기 어려워하는 친구가 있으면 공감하고 함께 도와주며 같이 성장하기로 했어요.",
        nextButtonLabel: "약속 보러 가기",
      },
      promises: [
        {
          text: "선생님·친구와 협력하며 함께 쓸 자세를 먼저 준비하겠습니다.",
          source: "활용 전·40쪽",
        },
        {
          text: "사용하기 어려워하는 친구가 있으면 함께 도와주겠습니다.",
          source: "활용 중·40쪽",
        },
        {
          text: "혼자만이 아니라 친구들과 함께 성장하도록 노력하겠습니다.",
          source: "활용 후·41쪽",
        },
      ],
    },
    {
      id: "safety",
      order: 4,
      name: "안전성",
      fileLabel: "04_안전성.game",
      color: "#B3F2DF", // 파스텔 소다 민트
      keyColor: "#2FD1A2", // 배지 키컬러: 소다 민트
      keyTextColor: "#1E1B2E",
      badge: {
        label: "안전성 배지",
        imageSrc: "assets/badge_04_safety.png",
        isAiGenerated: true,
      },
      comicPanels: [
        {
          imageSrc: "assets/comic_safety_1.jpg",
          audioSrc: "assets/comic_safety_1.wav",
          speaker: "민수",
          text: "태블릿 켜고 즐겁게 시작해 볼까?",
          bubblePos: "top-left",
          tail: "down-center",
          isAiGenerated: true,
        },
        {
          imageSrc: "assets/comic_safety_2.jpg",
          audioSrc: "assets/comic_safety_2.wav",
          speaker: "민수",
          text: "내 이름이랑 전화번호를 적어 볼까?",
          bubblePos: "top-left",
          tail: "down-center",
          isAiGenerated: true,
        },
        {
          imageSrc: "assets/comic_safety_3.jpg",
          audioSrc: "assets/comic_safety_3.wav",
          speaker: "선생님",
          text: "잠깐! 소중한 개인정보는 꼭 지켜야지.",
          bubblePos: "top-left-wide",
          tail: "right",
          isAiGenerated: true,
        },
        {
          imageSrc: "assets/comic_safety_4.jpg",
          audioSrc: "assets/comic_safety_4.wav",
          speaker: "민수",
          text: "맞아! 개인정보는 절대 안 적을래!",
          bubblePos: "top-left",
          tail: "down-left",
          isAiGenerated: true,
        },
      ],
      descriptionTitle: "안전성",
      description: "오류와 유해물에서 몸과 마음, 개인정보를 안전하게 지켜요.",
      descriptionSource: "15쪽",
      mission: {
        type: "hidePrivacy",
        icon: "🙈",
        tag: "미션",
        title: "사진 속 개인정보 찾아 가리기",
        situation:
          "오늘 수업 사진을 학급 게시판에 올리기 전에 사진 속에 위험한 정보가 없는지 확인해요.",
        instruction:
          "다른 사람이 알면 안 되는 개인정보나 계정 정보가 보이는 곳만 찾아 눌러 가림 스티커를 붙여요.",
        screenTitle: "학급 게시판 올리기 전 · 사진 편집 창",
        items: [
          {
            id: "nametag",
            emoji: "🏷️",
            text: "책상 모서리에 크게 보이는 '4학년 2반 김민수' 이름표",
            shouldHide: true,
          },
          {
            id: "address",
            emoji: "🏠",
            text: "가방 고리에 달린 집 주소와 엄마 전화번호 택",
            shouldHide: true,
          },
          {
            id: "password",
            emoji: "🔑",
            text: "태블릿 뒷면 메모지에 적힌 비밀번호 글씨",
            shouldHide: true,
          },
          {
            id: "plant",
            emoji: "🌿",
            text: "책상 위 과학 관찰용 강낭콩 화분",
            shouldHide: false,
          },
          {
            id: "notebook",
            emoji: "🎨",
            text: "내가 직접 그린 봄꽃 그림 공책",
            shouldHide: false,
          },
        ],
        hint: "이름·주소·전화번호·비밀번호처럼 '나를 알아내거나 계정에 들어갈 수 있는 정보'를 찾아보세요.",
        completeTitle: "미션 완료!",
        learned:
          "이름·주소·전화번호 같은 개인정보와 계정 정보를 드러내거나 입력하지 않고 소중히 지키기로 했어요.",
        nextButtonLabel: "약속 보러 가기",
      },
      promises: [
        {
          text: "이름·주소·전화번호 같은 개인정보와 계정 정보를 드러내거나 AI에 입력하지 않겠습니다.",
          source: "활용 전·40쪽",
        },
        {
          text: "수업 중 디벗으로 게임·유튜브·SNS 같은 수업과 무관한 것을 보지 않겠습니다.",
          source: "활용 중·40쪽",
        },
        {
          text: "디벗을 소중하게 다루고, 안전한 이동·보관·사용법을 실천하겠습니다.",
          source: "활용 전·40쪽",
        },
      ],
    },
    {
      id: "transparency",
      order: 5,
      name: "투명성",
      fileLabel: "05_투명성.game",
      color: "#DAD0FF", // 파스텔 라벤더
      keyColor: "#9B7BFF", // 배지 키컬러: 라벤더 퍼플
      keyTextColor: "#FFFFFF",
      badge: {
        label: "투명성 배지",
        imageSrc: "assets/badge_05_transparency.png",
        isAiGenerated: true,
      },
      comicPanels: [
        {
          imageSrc: "assets/comic_transparency_1.jpg",
          audioSrc: "assets/comic_transparency_1.wav",
          speaker: "민수",
          text: "태블릿이랑 책으로 발표 자료 만들자!",
          bubblePos: "top-left",
          tail: "down-center",
          isAiGenerated: true,
        },
        {
          imageSrc: "assets/comic_transparency_2.jpg",
          audioSrc: "assets/comic_transparency_2.wav",
          speaker: "민수",
          text: "어디서 봤는지는 안 써도 되겠지?",
          bubblePos: "top-left",
          tail: "down-center",
          isAiGenerated: true,
        },
        {
          imageSrc: "assets/comic_transparency_3.jpg",
          audioSrc: "assets/comic_transparency_3.wav",
          speaker: "민재",
          text: "가져온 자료의 출처를 꼭 밝혀 줘야 해.",
          bubblePos: "top-left-wide",
          tail: "right",
          isAiGenerated: true,
        },
        {
          imageSrc: "assets/comic_transparency_4.jpg",
          audioSrc: "assets/comic_transparency_4.wav",
          speaker: "민수",
          text: "정직하게 출처를 적으니까 더 멋져!",
          bubblePos: "top-left",
          tail: "down-left",
          isAiGenerated: true,
        },
      ],
      descriptionTitle: "투명성",
      description: "어디에 어떻게 썼는지 솔직히 알려 믿을 수 있게 해요.",
      descriptionSource: "15쪽",
      mission: {
        type: "dragSource",
        icon: "📎",
        tag: "미션",
        title: "가져온 자료에 출처 붙이기",
        situation: "책과 인터넷, 선생님 자료와 내 생각을 모아 봄꽃 발표 자료를 거의 다 만들었어요.",
        instruction:
          "아래의 출처 딱지를 끌어다 알맞은 발표 자료 칸에 각각 붙이세요. (정확하지 않은 딱지 1개는 남기세요.)",
        screenTitle: "'우리나라 봄꽃' 발표 자료 편집",
        slots: [
          {
            id: "azalea",
            emoji: "🌸",
            label: "진달래 설명 글",
            acceptTagId: "book",
          },
          {
            id: "forsythia",
            emoji: "🌼",
            label: "개나리 사진",
            acceptTagId: "web",
          },
          {
            id: "chart",
            emoji: "📊",
            label: "꽃이 피는 달 표",
            acceptTagId: "sheet",
          },
          {
            id: "thought",
            emoji: "✏️",
            label: "내가 느낀 점",
            acceptTagId: "mine",
          },
        ],
        items: [
          {
            id: "book",
            emoji: "📘",
            text: "「어린이 식물 도감」 24쪽",
          },
          {
            id: "web",
            emoji: "🌐",
            text: "에듀넷·티-클리어 사진 자료",
          },
          {
            id: "sheet",
            emoji: "🏫",
            text: "선생님께서 주신 수업 활동지",
          },
          {
            id: "mine",
            emoji: "💡",
            text: "내가 스스로 생각한 내용",
          },
          {
            id: "unknown",
            emoji: "❓",
            text: "어디선가 본 내용",
          },
        ],
        hint: "어디에서 가져왔는지 정확히 알 수 있는 딱지를 고르고, 내가 직접 쓴 부분도 따로 표시해 줘요.",
        completeTitle: "미션 완료!",
        learned: "가져온 자료의 출처와 내가 스스로 생각한 부분을 솔직하게 구분해 밝히기로 했어요.",
        nextButtonLabel: "약속 보러 가기",
      },
      promises: [
        {
          text: "디벗과 AI·에듀테크를 써도 되는 범위를 선생님께 미리 안내받겠습니다.",
          source: "활용 전·40쪽",
        },
        {
          text: "결과물에서 가져온 자료가 있는 부분은 출처를 정직하게 밝히고 표시하겠습니다.",
          source: "활용 중·40쪽",
        },
        {
          text: "가져온 자료의 출처와 내가 스스로 생각한 부분을 구분하여 밝히겠습니다.",
          source: "활용 후·41쪽",
        },
      ],
    },
  ],
};
