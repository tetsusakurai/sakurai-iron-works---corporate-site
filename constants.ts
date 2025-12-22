import { NavItem, Page, EquipmentItem } from './types';

export const NAV_ITEMS: NavItem[] = [
  { id: Page.TOP, label: 'トップ', enLabel: 'TOP' },
  { id: Page.COMPANY, label: '会社案内', enLabel: 'COMPANY' },
  { id: Page.EQUIPMENT, label: '設備一覧', enLabel: 'EQUIPMENT' },
  { id: Page.CONTACT, label: 'お問い合わせ', enLabel: 'CONTACT' },
];

export const STRENGTHS = [
  {
    id: 1,
    title: "一貫体制",
    enTitle: "INTEGRATED SYSTEM",
    desc: "設計から切削、組立、そして調整まで。社内で完結するワンストップ体制が、圧倒的なスピードと品質保証を実現します。"
  },
  {
    id: 2,
    title: "超精密切削",
    enTitle: "PRECISION CUTTING",
    desc: "ミクロン単位の精度を要求される生産技術設備の部品加工。最新鋭の設備と熟練のプログラミングで、難削材にも対応します。"
  },
  {
    id: 3,
    title: "匠の技術",
    enTitle: "CRAFTSMANSHIP",
    desc: "データだけでは測れない「感覚」の領域。デジタルとアナログ（匠の技）を融合させ、唯一無二の装置を生み出します。"
  }
];

export const EQUIPMENT_LIST: EquipmentItem[] = [
  { 
    name: "3軸マシニングセンタ（1000x500x600mm）", 
    count: 3, 
    description: "複雑な形状も一工程で加工に対応。高精度な切削を実現します。",
    image: "/haas-vf3-p220228035_1.png"
  },
  { 
    name: "大型ベース用マシニングセンタ(3000x1500x250mm)", 
    count: 1, 
    description: "薄物専用機。薄くて幅広いワークに特化した大型マシニングセンタ。",
    image: "/asset-8160292-image-12187699.jpg"
  },
  { 
    name: "汎用旋盤（センタ800mm,スイング470mm）", 
    count: 1, 
    description: "熟練工による手動制御で、多様な形状に対応。円筒形状の精密加工。複合加工機は含みません。",
    image: "/detail_141278_1.jpg"
  },
  { 
    name: "黒染め設備", 
    count: 1, 
    description: "金属表面の黒染め処理に対応。防錆性と外観品質を向上させます。",
    image: "/images.jpg"
  },
  { 
    name: "溶接機", 
    count: 2, 
    description: "アーク溶接機，半自動アーク溶接機をそれぞれ1台ずつ保有。",
    image: "/download.jpg"
  },
  { 
    name: "3次元測定機", 
    count: 1, 
    description: "高精度な3次元測定により、加工品の寸法精度を数値で確認。品質管理の最終チェックを行います。",
    image: "/download2.jpg"
  },
  { 
    name: "CAD/CAMシステム", 
    count: 5, 
    description: "最新の3D（Solidworks）を採用。2D（AutoCAD）と併用。",
    image: "/SOLIDWORKS-3D-CAD-1024x554.jpg"
  },
 
]

export const COMPANY_INFO = {
  name: "有限会社　櫻井鉄工所",
  ceo: "代表取締役 櫻井 敦",
  address: "〒322-0011 栃木県鹿沼市白桑田515-5",
  business: "生産技術設備作成、産業用機械設計・組立",
  established: "1946年 2月",
  capital: "300万円"
};

// ロゴ画像のパス（publicフォルダ内の画像を指定）
// 例: "/logo.png" または "/images/logo.png"
// ロゴがない場合は null または undefined に設定
export const LOGO_PATH: string | null = "/logo.png";
