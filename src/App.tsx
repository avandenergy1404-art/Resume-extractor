import React, { useState, useRef, useMemo, useEffect } from 'react';
import { extractTextFromPdf } from './services/pdfService';
import { parseResumeWithAI } from './services/geminiService';
import { exportToExcel } from './services/excelService';
import { ResumeData } from './types';
import { FileText, Upload, Play, Trash2, Download, AlertCircle, CheckCircle2, Loader2, Key, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

export default function App() {
  const [resumes, setResumes] = useState<ResumeData[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [isWaiting, setIsWaiting] = useState(false);
  const [hasApiKey, setHasApiKey] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const checkApiKey = async () => {
      if (window.aistudio) {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        setHasApiKey(hasKey);
      }
    };
    checkApiKey();
  }, []);

  const handleOpenApiKeyDialog = async () => {
    if (window.aistudio) {
      await window.aistudio.openSelectKey();
      setHasApiKey(true);
    }
  };

  const stats = useMemo(() => {
    return {
      total: resumes.length,
      completed: resumes.filter(r => r.status === 'completed').length,
      processing: resumes.filter(r => r.status === 'processing').length,
      pending: resumes.filter(r => r.status === 'pending').length,
      error: resumes.filter(r => r.status === 'error').length,
    };
  }, [resumes]);

  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []) as File[];
    if (files.length > 500) {
      alert("حداکثر ۵۰۰ فایل مجاز است.");
      return;
    }

    const newResumes: ResumeData[] = files.map((file, index) => ({
      id: `${Date.now()}-${index}`,
      fileName: file.name,
      status: 'pending',
      fullName: '',
      mobile: '',
      email: '',
      city: '',
      lastDegree: '',
      university: '',
      major: '',
      currentJobTitle: '',
      totalExperienceYears: '',
      technicalSkills: '',
      englishLevel: '',
      lastCompany: '',
      allCompanies: '',
      linkedinLink: '',
      militaryStatus: '',
      birthDate: '',
      maritalStatus: '',
      specializedSoftware: '',
      certificates: '',
      softSkills: '',
      requestedSalary: ''
    }));

    setResumes(prev => [...prev, ...newResumes]);
    setStatusMessage(`تعداد ${newResumes.length} فایل جدید به لیست اضافه شد.`);
  };

  const processResumes = async (targetResumes?: ResumeData[]) => {
    const listToProcess = targetResumes || resumes;
    if (listToProcess.length === 0) return;
    
    if (!hasApiKey) {
      alert("لطفاً ابتدا کلید API خود را تنظیم کنید.");
      await handleOpenApiKeyDialog();
      return;
    }
    
    setIsProcessing(true);
    setStatusMessage('در حال آماده‌سازی برای شروع عملیات...');

    const fileList: File[] = fileInputRef.current?.files ? Array.from(fileInputRef.current.files) : [];

    for (let i = 0; i < listToProcess.length; i++) {
      const currentResume = listToProcess[i];
      
      if (currentResume.status === 'completed') {
        continue;
      }

      const file = fileList.find(f => f.name === currentResume.fileName);
      if (!file) continue;

      setResumes(prev => prev.map(r => 
        r.id === currentResume.id ? { ...r, status: 'processing' } : r
      ));

      let success = false;
      let retries = 0;

      while (!success && retries < 2) {
        try {
          const text = await extractTextFromPdf(file);
          const aiResult = await parseResumeWithAI(text);
          
          setResumes(prev => prev.map(r => 
            r.id === currentResume.id ? { ...r, ...aiResult, status: 'completed' } : r
          ));
          success = true;
          
          if (i < listToProcess.length - 1) {
            setStatusMessage('رعایت وقفه ۶ ثانیه‌ای برای محدودیت API...');
            await delay(6000);
          }
        } catch (error: any) {
          console.error(error);
          if (error.message?.includes('429')) {
            setIsWaiting(true);
            setStatusMessage('محدودیت سرعت! ۶۰ ثانیه انتظار...');
            await delay(60000);
            setIsWaiting(false);
            retries++;
          } else if (error.message?.includes('Requested entity was not found')) {
            setHasApiKey(false);
            setIsProcessing(false);
            alert("کلید API نامعتبر است. لطفاً دوباره تنظیم کنید.");
            return;
          } else {
            setResumes(prev => prev.map(r => 
              r.id === currentResume.id ? { ...r, status: 'error', error: 'خطا در تحلیل' } : r
            ));
            break;
          }
        }
      }
    }

    setIsProcessing(false);
    setStatusMessage('تحلیل تمام رزومه‌ها به پایان رسید.');
  };

  const handleRetryErrors = () => {
    const resumesToRetry = resumes.map(r => 
      r.status === 'error' ? { ...r, status: 'pending' as const } : r
    );
    setResumes(resumesToRetry);
    processResumes(resumesToRetry);
  };

  const clearAll = () => {
    if (confirm('آیا از پاکسازی لیست اطمینان دارید؟')) {
      setResumes([]);
      setStatusMessage('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="flex h-screen w-full bg-[#F8FAFC] text-slate-900 font-sans overflow-hidden border border-slate-200" dir="rtl">
      {/* Sidebar Navigation */}
      <aside className="w-72 bg-slate-50 border-l border-slate-200 flex flex-col p-6 gap-8 overflow-y-auto">
        <div>
          <div className="flex items-center gap-3 mb-8">
            <div className="bg-indigo-600 p-2 rounded-lg text-white shadow-md shadow-indigo-100">
              <FileText size={20} />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-800 leading-tight">پنل رزومه</h1>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">تحلیل هوشمند Gemini</p>
            </div>
          </div>

          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 block">وضعیت سیستم</label>
          <div className="space-y-4">
            <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-500">پیشرفت کل</span>
                <span className="text-xs font-black text-indigo-600">{Math.round((stats.completed / (stats.total || 1)) * 100)}%</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${(stats.completed / (stats.total || 1)) * 100}%` }}
                  className="bg-indigo-500 h-full shadow-[0_0_10px_rgba(99,102,241,0.3)]"
                />
              </div>
            </div>

            <button
              onClick={handleOpenApiKeyDialog}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-bold transition-all border ${
                hasApiKey 
                ? 'bg-white text-emerald-600 border-emerald-100 hover:bg-emerald-50' 
                : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 animate-pulse'
              }`}
            >
              <div className="flex items-center gap-2">
                <Key size={16} />
                <span>{hasApiKey ? 'کلید فعال است' : 'تنظیم کلید API'}</span>
              </div>
              {hasApiKey && <CheckCircle2 size={14} className="text-emerald-500" />}
            </button>
          </div>
        </div>

        <div>
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 block">راهنمای استفاده</label>
          <div className="p-4 bg-indigo-900 text-indigo-100 rounded-2xl space-y-3 shadow-lg shadow-indigo-200">
            <p className="text-[11px] leading-relaxed opacity-90">
              برای شروع، فایل‌های PDF رزومه خود را انتخاب کنید (تا ۵۰۰ عدد). سیستم با رعایت محدودیت‌های نرخ فراخوانی API به صورت هوشمند داده‌ها را استخراج می‌کند.
            </p>
            <div className="flex items-center gap-2 pt-2 border-t border-indigo-800">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[10px] font-bold uppercase tracking-wider">آماده پردازش</span>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header / App Bar */}
        <header className="flex items-center justify-between px-8 py-4 bg-white border-b border-slate-200 shadow-sm z-10">
          <div className="flex items-center gap-4 text-sm font-bold text-slate-400">
            <span>داشبورد اصلی</span>
            <span className="opacity-30">/</span>
            <span className="text-slate-800">لیست رزومه‌ها</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => exportToExcel(resumes)}
              disabled={stats.completed === 0}
              className={`flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-bold transition-all shadow-sm ${
                stats.completed === 0
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-100'
              }`}
            >
              <Download size={16} />
              خروجی اکسل (.XLSX)
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col p-8 overflow-y-auto">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            {[
              { label: 'کل رزومه‌ها', val: stats.total, color: 'text-slate-800', border: 'border-slate-200', icon: <FileText size={18} className="text-slate-400" /> },
              { label: 'تکمیل شده', val: stats.completed, color: 'text-emerald-600', border: 'border-emerald-100 bg-emerald-50/30', icon: <CheckCircle2 size={18} className="text-emerald-500" /> },
              { label: 'درحال پردازش', val: stats.processing, color: 'text-indigo-600', border: 'border-indigo-100 bg-indigo-50/30', icon: <Loader2 size={18} className="text-indigo-500 animate-spin" /> },
              { label: 'خطاها', val: stats.error, color: 'text-rose-600', border: 'border-rose-100 bg-rose-50/30', icon: <AlertCircle size={18} className="text-rose-500" /> },
            ].map((s, i) => (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                key={i}
                className={`p-5 rounded-2xl border ${s.border} shadow-sm flex flex-col justify-between h-32`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{s.label}</span>
                  {s.icon}
                </div>
                <h3 className={`text-3xl font-black ${s.color}`}>{s.val}</h3>
              </motion.div>
            ))}
          </div>

          {/* Controls Bar */}
          <div className="flex items-center justify-between mb-6 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-4">
              <input
                type="file"
                multiple
                accept=".pdf"
                className="hidden"
                id="resume-upload"
                onChange={handleFileChange}
                ref={fileInputRef}
                disabled={isProcessing}
              />
              <label
                htmlFor="resume-upload"
                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer border ${
                  isProcessing ? 'bg-slate-50 text-slate-300 border-slate-100' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 shadow-sm'
                }`}
              >
                <Upload size={16} />
                انتخاب فایل‌ها
              </label>

              <div className="h-6 w-px bg-slate-200 mx-2" />

              <button
                onClick={() => processResumes()}
                disabled={isProcessing || resumes.length === 0 || stats.pending === 0}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all shadow-md active:scale-95 ${
                  isProcessing || resumes.length === 0 || stats.pending === 0
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none'
                    : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-100'
                }`}
              >
                <Play size={16} fill="currentColor" />
                شروع تحلیل هوشمند
              </button>

              {stats.error > 0 && (
                <button
                  onClick={handleRetryErrors}
                  disabled={isProcessing}
                  className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all border border-rose-200 text-rose-600 hover:bg-rose-50 ${
                    isProcessing ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  <RotateCcw size={16} />
                  تلاش مجدد خطاها ({stats.error})
                </button>
              )}

              <button
                onClick={clearAll}
                disabled={isProcessing || resumes.length === 0}
                className="px-4 py-2 text-sm font-bold text-slate-400 hover:text-rose-500 transition-colors"
              >
                پاکسازی لیست
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs font-bold text-slate-400">
              <AnimatePresence mode="wait">
                {statusMessage && (
                  <motion.div
                    key={statusMessage}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="flex items-center gap-2 text-indigo-600"
                  >
                    {isWaiting ? <div className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-ping" /> : <div className="w-1 h-1 bg-indigo-400 rounded-full" />}
                    <span>{statusMessage}</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Table Container */}
          <div className="flex-1 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col">
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">نام فایل</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">نام متقاضی</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">تخصص اصلی</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">آخرین مدرک</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">وضعیت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {resumes.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-8 py-32 text-center">
                        <div className="flex flex-col items-center gap-4 opacity-20">
                          <FileText size={64} className="text-slate-400" />
                          <p className="text-lg font-bold text-slate-500 tracking-tight">هنوز رزومه‌ای آپلود نشده است</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    resumes.map((resume, idx) => (
                      <tr
                        key={resume.id}
                        className="hover:bg-slate-50/50 transition-colors group cursor-default"
                      >
                        <td className="px-6 py-4">
                          <div className="text-[11px] font-mono text-slate-400 max-w-[150px] truncate bg-slate-100/50 px-2 py-1 rounded inline-block" title={resume.fileName}>
                            {resume.fileName}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm font-bold text-slate-700">{resume.fullName || '---'}</td>
                        <td className="px-6 py-4 text-sm text-slate-500">{resume.currentJobTitle || '---'}</td>
                        <td className="px-6 py-4 text-sm text-slate-500">{resume.lastDegree || '---'}</td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex justify-center">
                            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold border ${
                              resume.status === 'pending' ? 'bg-slate-50 text-slate-500 border-slate-100' :
                              resume.status === 'processing' ? 'bg-indigo-50 text-indigo-600 border-indigo-100 animate-pulse' :
                              resume.status === 'completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                              'bg-rose-50 text-rose-700 border-rose-100'
                            }`}>
                              {resume.status === 'processing' && <Loader2 size={10} className="animate-spin" />}
                              {resume.status === 'pending' ? 'در انتظار' :
                               resume.status === 'processing' ? 'درحال تحلیل' :
                               resume.status === 'completed' ? 'تکمیل شد' :
                               '⚠️ خطا'}
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {/* Status Bar */}
            <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-[10px] font-bold text-slate-400 tracking-wider">
               <div className="flex gap-4 uppercase">
                  <div className="flex items-center gap-1.5">
                    <div className={`w-1.5 h-1.5 rounded-full ${hasApiKey ? 'bg-emerald-500' : 'bg-amber-500'}`}></div>
                    <span>Gemini API: {hasApiKey ? 'آماده' : 'منتظر کلید'}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span>مجموع اقلام:</span>
                    <span className="text-slate-800">{stats.total}</span>
                  </div>
               </div>
               <div className="opacity-60 flex gap-4 uppercase">
                  <span>Safe Client-Side Parsing</span>
                  <span>|</span>
                  <span>AES Protected</span>
               </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
