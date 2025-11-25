
import { InventoryItem, User, UserRole, GoodsItem, GoodsResponse } from '../types';
import { API_BASE_URL, USE_MOCK_DATA } from '../constants';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// --- 1. Mock Service ---
const MockService = {
  login: async (username: string, password: string): Promise<User> => {
    await delay(800); 
    if (username === 'admin') return { id: 1, username: 'admin', role: UserRole.ADMIN, token: 'mock-token' };
    if (username === 'worker') return { id: 2, username: 'worker', role: UserRole.WORKER, token: 'mock-token' };
    return { id: 99, username: username, role: UserRole.VIEWER, token: 'mock-guest-token' };
  },
  getInventory: async (): Promise<InventoryItem[]> => {
    await delay(500);
    return [
      { id: 1, sku: '50023001', name: '刹车片-前', quantity: 450, location: 'A01', category: '汽配', lastUpdated: '2023-11-01' },
      { id: 2, sku: '50023002', name: '机油滤清器', quantity: 120, location: 'A02', category: '消耗品', lastUpdated: '2023-11-02' },
    ];
  },
  updateStock: async (item: Partial<InventoryItem>): Promise<InventoryItem> => {
    await delay(600);
    return { id: Math.random(), sku: item.sku || '', name: item.name || '', quantity: item.quantity || 0, location: item.location || '', category: '', lastUpdated: '' };
  },
  getGoodsList: async (page=1, limit=20): Promise<GoodsResponse> => {
    await delay(600);
    return {
        count: 2,
        next: null,
        previous: null,
        results: [
            { id: 1, goods_code: 'MOCK-001', goods_desc: 'Mock Item 1', goods_price: 100 },
            { id: 2, goods_code: 'MOCK-002', goods_desc: 'Mock Item 2', goods_price: 50 }
        ],
        goods_unit_list: ['PCS'],
        goods_class_list: ['General'],
        goods_brand_list: ['BrandA'],
        goods_color_list: [],
        goods_shape_list: [],
        goods_specs_list: [],
        goods_origin_list: [],
        supplier_list: []
    };
  },
  createGoods: async (item: Partial<GoodsItem>): Promise<any> => { await delay(500); return item; },
  updateGoods: async (id: number, item: Partial<GoodsItem>): Promise<any> => { await delay(500); return item; },
  deleteGoods: async (id: number): Promise<any> => { await delay(500); return true; }
};

// --- 2. Real Service (GreaterWMS) ---
const RealService = {
  login: async (username: string, password: string): Promise<User> => {
    try {
      const url = `${API_BASE_URL}/login/`; 
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name: username, password: password }), 
      });
      const resData = await response.json();
      
      if (resData.code === "1011" || !resData.data || !resData.data.openid) {
         throw new Error(resData.msg || 'Login Failed');
      }
      const userData = resData.data;
      let role = UserRole.WORKER;
      if (username.toLowerCase() === 'admin') role = UserRole.ADMIN;

      return {
        id: userData.user_id,
        username: userData.name,
        role: role,
        token: userData.openid, 
        openid: userData.openid
      };
    } catch (error: any) {
      throw error;
    }
  },

  getInventory: async (): Promise<InventoryItem[]> => {
    try {
      const userStr = localStorage.getItem('wms_user');
      if (!userStr) throw new Error('No Auth');
      const user = JSON.parse(userStr);
      const url = `${API_BASE_URL}/stock/stock/?page=1&limit=100&openid=${user.openid}`; 
      
      const response = await fetch(url, {
        method: 'GET',
        headers: { 
          'Content-Type': 'application/json',
          'token': user.openid
        },
        credentials: 'include'
      });
      
      if (!response.ok) throw new Error(`API Error: ${response.status}`);
      const data = await response.json();
      const results = Array.isArray(data) ? data : (data.results || []);

      return results.map((item: any) => ({
        id: item.id,
        sku: item.goods_code,
        name: item.goods_desc,
        quantity: item.stock_qty,
        location: item.bin_name,
        category: item.goods_class,
        lastUpdated: item.update_time
      }));
    } catch (error) {
      console.error("Fetch Stock Error:", error);
      return []; 
    }
  },

  updateStock: async (item: Partial<InventoryItem>): Promise<InventoryItem> => {
    try {
      const userStr = localStorage.getItem('wms_user');
      if (!userStr) throw new Error('No Auth');
      const user = JSON.parse(userStr);
      const url = `${API_BASE_URL}/stock/stock/`;
      
      const payload = {
        goods_code: item.sku,
        goods_desc: item.name,
        stock_qty: item.quantity,
        bin_name: item.location,
        goods_class: item.category,
        openid: user.openid
      };

      const response = await fetch(url, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'token': user.openid
        },
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      if (!response.ok) throw new Error('Update Failed');
      const resData = await response.json();
      return {
        id: resData.id,
        sku: resData.goods_code,
        name: resData.goods_desc,
        quantity: resData.stock_qty,
        location: resData.bin_name,
        category: resData.goods_class,
        lastUpdated: new Date().toISOString()
      };
    } catch (error) {
      throw error;
    }
  },

  // === GOODS LIST (Fixed URL & Pagination) ===
  getGoodsList: async (page: number = 1, limit: number = 20, filter: string = ''): Promise<GoodsResponse> => {
    try {
        const userStr = localStorage.getItem('wms_user');
        if (!userStr) throw new Error('No Auth');
        const user = JSON.parse(userStr);
  
        // FIX: URL changed to /goods/ (standard DRF viewset)
        let url = `${API_BASE_URL}/goods/?page=${page}&limit=${limit}&openid=${user.openid}`;
        if (filter) {
            url += `&goods_desc__icontains=${encodeURIComponent(filter)}`;
        }
        
        const response = await fetch(url, {
          method: 'GET',
          headers: { 
            'Content-Type': 'application/json',
            'token': user.openid // FIX: Add Auth Header
          },
          credentials: 'include'
        });
        
        if (!response.ok) throw new Error('Fetch Failed');
        const data = await response.json();
        
        return {
            count: data.count || 0,
            next: data.next,
            previous: data.previous,
            results: data.results || [],
            goods_unit_list: data.goods_unit_list || [],
            goods_class_list: data.goods_class_list || [],
            goods_brand_list: data.goods_brand_list || [],
            goods_color_list: data.goods_color_list || [],
            goods_shape_list: data.goods_shape_list || [],
            goods_specs_list: data.goods_specs_list || [],
            goods_origin_list: data.goods_origin_list || [],
            supplier_list: data.supplier_list || []
        };
    } catch (error) {
        console.error("Fetch Goods Error:", error);
        return { count: 0, next: null, previous: null, results: [], goods_unit_list:[], goods_class_list:[], goods_brand_list:[], goods_color_list:[], goods_shape_list:[], goods_specs_list:[], goods_origin_list:[], supplier_list:[] };
    }
  },

  createGoods: async (item: Partial<GoodsItem>): Promise<any> => {
    const userStr = localStorage.getItem('wms_user');
    const user = JSON.parse(userStr || '{}');
    const payload = { ...item, creater: user.username, openid: user.openid };
    
    const response = await fetch(`${API_BASE_URL}/goods/`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'token': user.openid 
        },
        credentials: 'include',
        body: JSON.stringify(payload)
    });
    if (!response.ok) {
         const err = await response.json();
         throw new Error(err.detail || 'Create Failed');
    }
    return await response.json();
  },

  updateGoods: async (id: number, item: Partial<GoodsItem>): Promise<any> => {
    const userStr = localStorage.getItem('wms_user');
    const user = JSON.parse(userStr || '{}');
    const payload = { ...item, openid: user.openid };

    const response = await fetch(`${API_BASE_URL}/goods/${id}/`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'token': user.openid
        },
        credentials: 'include',
        body: JSON.stringify(payload)
    });
    if (!response.ok) throw new Error('Update Failed');
    return await response.json();
  },

  deleteGoods: async (id: number): Promise<any> => {
    const user = JSON.parse(localStorage.getItem('wms_user') || '{}');

    const response = await fetch(`${API_BASE_URL}/goods/${id}/`, {
        method: 'DELETE',
        headers: { 
          'Content-Type': 'application/json',
          'token': user.openid
        },
        credentials: 'include'
    });
    if (!response.ok) throw new Error('Delete Failed');
    return true;
  }
};

export const DjangoService = USE_MOCK_DATA ? MockService : RealService;
