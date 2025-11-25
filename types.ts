
export enum UserRole {
  ADMIN = 'ADMIN',
  WORKER = 'WORKER',
  VIEWER = 'VIEWER'
}

export interface User {
  id: string | number;
  username: string;
  role: UserRole;
  token?: string;
  openid?: string; 
}

export interface InventoryItem {
  id: string | number;
  sku: string;        
  name: string;       
  quantity: number;   
  location: string;   
  category: string;   
  lastUpdated: string; 
}

// 商品基础资料接口 (对应 Django ListModel)
export interface GoodsItem {
  id?: number; // Optional for new items
  goods_code: string;
  goods_desc: string;
  goods_supplier?: string;
  goods_weight?: number;
  goods_w?: number;
  goods_d?: number;
  goods_h?: number;
  unit_volume?: number;
  goods_unit?: string;
  goods_class?: string;
  goods_brand?: string;
  goods_color?: string;
  goods_shape?: string;
  goods_specs?: string;
  goods_origin?: string;
  safety_stock?: number;
  goods_cost?: number;
  goods_price?: number;
  bar_code?: string;
  creater?: string;
  create_time?: string;
  update_time?: string;
}

// API 响应结构，包含数据和下拉选项
export interface GoodsResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: GoodsItem[];
  goods_unit_list: string[];
  goods_class_list: string[];
  goods_brand_list: string[];
  goods_color_list: string[];
  goods_shape_list: string[];
  goods_specs_list: string[];
  goods_origin_list: string[];
  supplier_list: string[];
}

export type Language = 'zh' | 'en';

export interface ScanResult {
  sku: string;
  timestamp: number;
}