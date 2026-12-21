import { NavItem, Page, EquipmentItem, BusinessItem } from './types';

export const NAV_ITEMS: NavItem[] = [
  { id: Page.TOP, label: 'トップ', enLabel: 'TOP' },
  { id: Page.COMPANY, label: '会社案内', enLabel: 'COMPANY' },
  { id: Page.EQUIPMENT, label: '設備一覧', enLabel: 'EQUIPMENT' },
  { id: Page.SERVICES, label: '専門技術', enLabel: 'TECHNOLOGIES' },
  { id: Page.CONTACT, label: 'お問い合わせ', enLabel: 'CONTACT' },
];

/** サイトナビに表示するオンライン受注（API 失敗時のフォールバック） */
export const ONLINE_ORDER_NAV = { label: 'オンライン受注', enLabel: 'ONLINE ORDER' };

export const PUBLIC_SERVICE_LINKS: { slug: string }[] = [{ slug: 'kurozome' }];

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

// 事業実績データ
export const BUSINESS_ITEMS: BusinessItem[] = [
  {
    id: 1,
    title: "パイプの曲げ加工",
    enTitle: "PIPE BENDING",
    description: "様々な材質・サイズのパイプを、お客様の仕様に合わせて精密に曲げ加工いたします。熟練の技術により、高精度な曲げ角度と曲げ半径を実現します。",
    details: "ステンレス、アルミ、鉄など多様な材質に対応。手動ベンダーから油圧ベンダーまで、用途に応じた最適な加工方法を選択いたします。",
    video: "/IMG_2690 - Trim.mp4"
  },
  {
    id: 2,
    title: "パイプの検査治具",
    enTitle: "PIPE INSPECTION JIGS",
    description: "パイプ製品の品質を正確に検査するための専用治具を設計・製作いたします。X軸、Y軸、Z軸それぞれを±0.3mm以内の精度ですべて検査される高精度な治具を提供いたします。",
    details: "実際の検査治具製作現場での作業により、複雑な形状のパイプ製品も正確に検査可能。寸法検査、形状検査、位置決め検査など、様々な検査工程に対応した治具を製作。高精度な測定を可能にする設計を行います。",
    image: "/IMG_0001.JPG",
    images: ["/IMG_0009.JPG", "/IMG_0035.JPG"]
  }
];
