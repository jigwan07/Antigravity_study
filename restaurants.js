// 고려대학교 근처 맛집 마스터 데이터셋
window.RESTAURANTS_DATA = [
  {
    id: "restaurant-1",
    name: "영철버거",
    zone: "참살이길",
    totalSeats: 10,
    distance: 120,
    description: "고대생들의 영원한 소울푸드, 역사와 전통의 맛있는 스트리트 버거 전문점.",
    imageUrl: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&auto=format&fit=crop&q=60",
    menuInfo: [
      { name: "스트리트버거", price: 6500 },
      { name: "치즈베이컨버거", price: 8000 },
      { name: "감자튀김 + 탄산음료", price: 3500 }
    ],
    mapCoords: { x: 45, y: 35 } // 가상 맵 상의 퍼센트 좌표
  },
  {
    id: "restaurant-2",
    name: "고기반찬",
    zone: "참살이길",
    totalSeats: 8,
    distance: 230,
    description: "집 밥이 그리울 때 찾는 곳! 든든하게 구워져 나오는 삼겹살 정식 맛집.",
    imageUrl: "https://images.unsplash.com/photo-1606787366850-de6330128bfc?w=500&auto=format&fit=crop&q=60",
    menuInfo: [
      { name: "삼겹살정식", price: 9500 },
      { name: "제육볶음정식", price: 9000 },
      { name: "김치찌개반찬", price: 8000 }
    ],
    mapCoords: { x: 50, y: 55 }
  },
  {
    id: "restaurant-3",
    name: "미소초밥",
    zone: "참살이길",
    totalSeats: 6,
    distance: 340,
    description: "깔끔하고 정갈한 초밥 피스들과 신선한 횟감이 돋보이는 참살이길 가성비 초밥집.",
    imageUrl: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=500&auto=format&fit=crop&q=60",
    menuInfo: [
      { name: "특선초밥 (12pcs)", price: 15000 },
      { name: "모듬초밥 (10pcs)", price: 12000 },
      { name: "연어롤", price: 11000 }
    ],
    mapCoords: { x: 38, y: 65 }
  },
  {
    id: "restaurant-4",
    name: "고대닭갈비",
    zone: "정문",
    totalSeats: 12,
    distance: 150,
    description: "매콤달콤한 소스에 깻잎 향 가득! 마무리는 무조건 날치알 볶음밥으로.",
    imageUrl: "https://images.unsplash.com/photo-1627308595229-7830a5c91f9f?w=500&auto=format&fit=crop&q=60",
    menuInfo: [
      { name: "뼈없는 닭갈비", price: 11000 },
      { name: "치즈 닭갈비", price: 13000 },
      { name: "날치알 볶음밥", price: 3000 }
    ],
    mapCoords: { x: 25, y: 20 }
  },
  {
    id: "restaurant-5",
    name: "매스플레이트",
    zone: "정문",
    totalSeats: 15,
    distance: 290,
    description: "푸짐한 양의 이탈리안 양식집. 두툼한 목살스테이크 샐러드와 필라프 추천.",
    imageUrl: "https://images.unsplash.com/photo-1544025162-d76694265947?w=500&auto=format&fit=crop&q=60",
    menuInfo: [
      { name: "목살 스테이크 샐러드", price: 21000 },
      { name: "베이컨 크림 파스타", price: 13900 },
      { name: "김치 필라프", price: 12900 }
    ],
    mapCoords: { x: 15, y: 30 }
  },
  {
    id: "restaurant-6",
    name: "어흥식당",
    zone: "후문/법대",
    totalSeats: 10,
    distance: 100,
    description: "가성비 넘치는 뜨거운 철판 스테이크와 육즙 가득한 함박스테이크 전문점.",
    imageUrl: "https://images.unsplash.com/photo-1558030006-450675393462?w=500&auto=format&fit=crop&q=60",
    menuInfo: [
      { name: "어흥 스테이크", price: 10900 },
      { name: "매콤 치즈 함박스테이크", price: 11900 },
      { name: "계란프라이 추가", price: 1000 }
    ],
    mapCoords: { x: 75, y: 15 }
  },
  {
    id: "restaurant-7",
    name: "특별식당",
    zone: "후문/법대",
    totalSeats: 5,
    distance: 180,
    description: "작고 아담하지만 맛은 특별한 일본식 덮밥(규동, 가츠동) 일품 맛집.",
    imageUrl: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=500&auto=format&fit=crop&q=60",
    menuInfo: [
      { name: "특별 규동", price: 9000 },
      { name: "더블 가츠동", price: 10500 },
      { name: "사케동 (생연어)", price: 14000 }
    ],
    mapCoords: { x: 82, y: 25 }
  },
  {
    id: "restaurant-8",
    name: "제기동쭈꾸미",
    zone: "제기동",
    totalSeats: 14,
    distance: 450,
    description: "불맛 강하게 볶아내 중독성 있는 매운맛을 가진 쭈꾸미와 쫄깃한 삼겹살의 환상 조합.",
    imageUrl: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&auto=format&fit=crop&q=60",
    menuInfo: [
      { name: "쭈꾸미 삼겹살 (1인)", price: 13000 },
      { name: "철판 쭈꾸미 (1인)", price: 12000 },
      { name: "셀프 주먹밥", price: 3000 }
    ],
    mapCoords: { x: 60, y: 85 }
  }
];
