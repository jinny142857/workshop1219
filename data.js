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
      mission: null,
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
      mission: null,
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
      mission: null,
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
      mission: null,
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
      mission: null,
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
