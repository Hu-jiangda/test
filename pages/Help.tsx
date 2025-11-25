
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { 
  ArrowLeft, 
  Server, 
  Smartphone, 
  BookOpen, 
  Terminal, 
  Cpu,
  Code,
  AlertTriangle,
  Zap,
  Camera,
  FileText,
  Settings
} from 'lucide-react';
import { API_BASE_URL, USE_MOCK_DATA } from '../constants';

export const Help: React.FC = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  // 状态管理：控制显示 "用户手册" 还是 "开发文档" 选项卡
  const [activeTab, setActiveTab] = useState<'user' | 'dev'>('user');

  return (
    <div className="pb-24 pt-6 px-4 bg-slate-50 min-h-full">
      {/* === 顶部导航栏 === */}
      <div className="flex items-center mb-6">
        {/* 返回按钮：跳转回设置页面 */}
        <button 
          onClick={() => navigate('/settings')} 
          className="p-2 -ml-2 mr-2 text-slate-600 bg-white rounded-full shadow-sm active:scale-95 transition"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-2xl font-bold text-slate-800">{t('help')}</h1>
      </div>

      {/* === 选项卡切换器 === */}
      <div className="bg-white p-1 rounded-xl shadow-sm border border-slate-200 flex mb-6">
        <button 
          onClick={() => setActiveTab('user')}
          className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all ${
            activeTab === 'user' ? 'bg-blue-100 text-blue-700' : 'text-slate-500 hover:bg-slate-50'
          }`}
        >
          用户手册
        </button>
        <button 
          onClick={() => setActiveTab('dev')}
          className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all ${
            activeTab === 'dev' ? 'bg-purple-100 text-purple-700' : 'text-slate-500 hover:bg-slate-50'
          }`}
        >
          开发 & 部署
        </button>
      </div>

      {/* === 内容区域 === */}
      <div className="space-y-6">
        
        {/* ====== 选项卡 1: 用户手册 (面向仓库作业人员) ====== */}
        {activeTab === 'user' && (
          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
            
            {/* 1. 账号说明 */}
            <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-100">
              <h2 className="text-lg font-bold text-slate-800 mb-3 flex items-center">
                 <BookOpen size={20} className="mr-2 text-blue-500" /> 1. 登录与账号
              </h2>
              <ul className="text-sm text-slate-600 list-disc pl-5 space-y-2">
                <li><strong>管理员 (Admin)</strong>: 拥有最高权限，可修改库存、配置系统参数。</li>
                <li><strong>操作员 (Worker)</strong>: 现场作业人员，主要进行扫码入库、盘点操作。</li>
                <li><strong>只读用户 (Viewer)</strong>: 仅可查看库存报表，无法提交任何修改。</li>
                <li><span className="text-amber-600 bg-amber-50 px-1 rounded">小贴士</span>: 在测试环境下，登录页点击“一键体验”可免密登录。</li>
              </ul>
            </div>

            {/* 2. 扫码操作说明 */}
            <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-100">
              <h2 className="text-lg font-bold text-slate-800 mb-3 flex items-center">
                 <Smartphone size={20} className="mr-2 text-blue-500" /> 2. 扫码与入库
              </h2>
              <div className="text-sm text-slate-600 space-y-3">
                <p>点击底部导航栏的 <strong>“扫码”</strong> 图标进入作业模式。</p>
                
                <div className="p-3 bg-blue-50 rounded-lg border border-blue-100">
                  <h4 className="font-bold text-blue-800 text-xs mb-1">模式 A: 自动扫描</h4>
                  <p className="text-xs">允许浏览器访问摄像头，将取景框对准物料条码或二维码。系统识别成功后会震动提示，并自动带出商品信息。</p>
                </div>
                
                <div className="p-3 bg-purple-50 rounded-lg border border-purple-100">
                  <h4 className="font-bold text-purple-800 text-xs mb-1">模式 B: 手动输入</h4>
                  <p className="text-xs">如果光线不足或条码破损，点击顶部的 <strong>“手动输入”</strong> 标签。在输入框输入 SKU 编码，回车即可查询。如果是新物料，系统会允许您录入名称和初始库存。</p>
                </div>
              </div>
            </div>

            {/* 3. 库存与 AI */}
             <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-100">
              <h2 className="text-lg font-bold text-slate-800 mb-3 flex items-center">
                 <Cpu size={20} className="mr-2 text-blue-500" /> 3. 库存与 AI 分析
              </h2>
              <p className="text-sm text-slate-600 mb-2 leading-relaxed">
                在 <strong>“库存”</strong> 页面，您可以搜索查看所有物料状态。
                <br/><br/>
                点击右上角的 <strong>“AI Assistant” (AI 助手)</strong> 按钮，集成的 Google Gemini 模型将自动分析当前的库存数据，为您识别滞销品或低库存风险，并给出专业的优化建议。
              </p>
            </div>

          </div>
        )}

        {/* ====== 选项卡 2: 开发部署 (面向技术人员) ====== */}
        {activeTab === 'dev' && (
          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
            
            {/* 1. APP 摄像头权限配置 (核心解决办法) */}
            <div className="bg-red-50 p-5 rounded-xl border border-red-100 shadow-sm">
              <h2 className="text-lg font-bold text-red-800 mb-3 flex items-center">
                 <Settings size={20} className="mr-2" /> 关键步骤：申请摄像头权限
              </h2>
              <div className="text-sm text-red-900">
                <p className="mb-2">
                  作为原生 App (APK) 运行时，必须在配置文件中显式声明权限，否则摄像头<strong>无法启动</strong>。
                </p>
                <p className="font-semibold text-xs mb-1">1. 打开文件:</p>
                <code className="text-[10px] bg-white px-2 py-1 rounded border border-red-200 block mb-2">android/app/src/main/AndroidManifest.xml</code>
                
                <p className="font-semibold text-xs mb-1">2. 粘贴代码 (在 &lt;application&gt; 标签上方):</p>
                <pre className="bg-slate-800 text-green-400 p-3 rounded-lg text-[10px] overflow-x-auto border-l-4 border-green-500 select-all">
{`<!-- 允许访问摄像头 -->
<uses-permission android:name="android.permission.CAMERA" />

<!-- 声明应用使用摄像头硬件 (可选) -->
<uses-feature android:name="android.hardware.camera" />`}
                </pre>
                <p className="text-[10px] text-slate-500 mt-2">修改后请重新执行 <code>npx cap sync</code> 和打包命令。</p>
              </div>
            </div>

            {/* 2. Gradle 构建修复 (Java 21 报错) */}
            <div className="bg-amber-50 p-5 rounded-xl border border-amber-100 shadow-sm">
              <h2 className="text-lg font-bold text-amber-800 mb-3 flex items-center">
                 <AlertTriangle size={20} className="mr-2" /> 修复打包报错: Java 21
              </h2>
              <div className="text-sm text-amber-900">
                <p className="mb-2">
                  如果您打包时遇到 <code>Invalid source release: 21</code>，请使用下方代码覆盖 <code>android/app/build.gradle</code> 中的对应部分。
                </p>
                <pre className="bg-slate-800 text-slate-300 p-3 rounded-lg text-[10px] overflow-x-auto select-all">
{`android {
    // ... 其他配置 ...
    
    // 1. 强制指定编译版本为 Java 17
    compileOptions {
        sourceCompatibility JavaVersion.VERSION_17
        targetCompatibility JavaVersion.VERSION_17
    }
}

// 2. 在文件最末尾添加此段代码 (解决依赖库冲突)
try {
    rootProject.allprojects {
        tasks.withType(JavaCompile) {
            sourceCompatibility = JavaVersion.VERSION_17
            targetCompatibility = JavaVersion.VERSION_17
        }
    }
} catch(Exception e) {}`}
                </pre>
              </div>
            </div>

            {/* 3. 命令行打包流程 */}
            <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-100">
              <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
                 <Terminal size={20} className="mr-2 text-purple-600" />
                 命令行打包 APK
              </h2>
              <div className="space-y-4">
                {/* 步骤 */}
                <div className="bg-slate-800 p-3 rounded-lg text-xs font-mono text-green-400 space-y-2 select-all">
                  <p># 1. 编译网页</p>
                  <p>npm run build</p>
                  <p className="text-slate-500"># 2. 同步资源</p>
                  <p>npx cap sync</p>
                  <p className="text-slate-500"># 3. 打包 Debug 版 APK</p>
                  <p>cd android && gradlew assembleDebug</p>
                </div>
                <div className="p-2 bg-green-50 border border-green-100 rounded text-[10px] text-green-800">
                   APK 输出位置: <code>android/app/build/outputs/apk/debug/app-debug.apk</code>
                </div>
              </div>
            </div>

            {/* 4. 真机调试 */}
            <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-100">
              <h2 className="text-lg font-bold text-slate-800 mb-3 flex items-center">
                 <Zap size={20} className="mr-2 text-blue-600" /> 调试技巧
              </h2>
              <div className="text-sm text-slate-600 space-y-2">
                <p>
                  <strong>实时热更新 (Live Reload):</strong>
                  <br/>
                  <code>npx cap run android --live --external</code>
                  <br/>
                  <span className="text-[10px] text-slate-400">手机将连接电脑服务器，修改代码后手机自动刷新。</span>
                </p>
                <p>
                  <strong>Chrome 远程调试:</strong>
                  <br/>
                  手机连接电脑并开启 USB 调试，电脑 Chrome 输入 <code>chrome://inspect</code> 即可看到手机网页并查看 Console 报错。
                </p>
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
};