import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected application error',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      const htmlLang =
        typeof document !== 'undefined'
          ? (document.documentElement.lang || 'ar').toLowerCase()
          : 'ar';
      const isAr = htmlLang === '' || htmlLang.startsWith('ar');
      const isTr = htmlLang.startsWith('tr');

      let friendlyHint = isAr
        ? 'حدث خطأ غير متوقع أثناء الاتصال بالمنصة. يرجى إعادة المحاولة.'
        : isTr
          ? 'Platforma bağlanırken beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.'
          : 'An unexpected error occurred while connecting. Please try again.';

      if (this.state.errorMessage.includes('Missing or insufficient permissions')) {
        friendlyHint = isAr
          ? 'عذراً، ليست لديك الصلاحية اللازمة لتنفيذ هذه العملية أو أن الجلسة بحاجة لتحديث.'
          : isTr
            ? 'Bu işlem için gerekli yetkiniz yok veya oturumunuzun yenilenmesi gerekiyor.'
            : 'You do not have permission for this action, or your session needs refreshing.';
      } else if (this.state.errorMessage.includes('Quota exceeded')) {
        friendlyHint = isAr
          ? 'تم الوصول للحد اليومي المجاني لقاعدة البيانات. يتم تجديد الحصة تلقائياً في اليوم التالي.'
          : isTr
            ? 'Ücretsiz günlük veritabanı kotasına ulaşıldı. Kota ertesi gün otomatik yenilenir.'
            : 'Daily free database quota reached. Quota resets automatically the next day.';
      } else if (
        this.state.errorMessage.includes('Failed to fetch dynamically imported module') ||
        this.state.errorMessage.includes('Importing a module script failed') ||
        this.state.errorMessage.includes('ChunkLoadError')
      ) {
        friendlyHint = isAr
          ? 'تم تحديث ملفات المنصة أو انقطع الاتصال مؤقتاً. يرجى إعادة تحميل الصفحة للمتابعة.'
          : isTr
            ? 'Platform dosyaları güncellendi veya bağlantı kesildi. Devam etmek için sayfayı yenileyin.'
            : 'Application files were updated or connection dropped temporarily. Reload to continue.';
      }

      const title = isAr ? 'تنبيه في النظام' : isTr ? 'Sistem Uyarısı' : 'System Notice';
      const retryLabel = isAr ? 'إعادة المحاولة' : isTr ? 'Tekrar Dene' : 'Try Again';

      return (
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          className="min-h-dvh bg-slate-50 flex items-center justify-center p-6 text-start"
        >
          <div className="max-w-md w-full bg-white rounded-3xl border border-rose-200 shadow-sm p-8 space-y-5 text-center">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h1 className="text-lg font-bold text-slate-900">{title}</h1>
              <p className="text-xs text-slate-600 leading-relaxed">{friendlyHint}</p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{retryLabel}</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
