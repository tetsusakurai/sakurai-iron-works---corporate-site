export enum Page {
  TOP = 'TOP',
  COMPANY = 'COMPANY',
  EQUIPMENT = 'EQUIPMENT',
  SERVICES = 'SERVICES',
  CONTACT = 'CONTACT'
}

export interface NavItem {
  id: Page;
  label: string;
  enLabel: string;
}

export interface EquipmentItem {
  name: string;
  count: number;
  description: string;
  image?: string; // 画像パス（publicフォルダからの相対パス）
  details?: string; // 詳細説明
}
