import React, { useState } from 'react';
import { Mail, Phone, MapPin } from 'lucide-react';
import { COMPANY_INFO } from '../constants';

export const ContactPage: React.FC = () => {
  const [formData, setFormData] = useState({
    company: '',
    name: '',
    email: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  // APIキー不要のGoogleマップ埋め込みURL
  // 住所から直接生成（APIキー不要）
  const address = COMPANY_INFO.address.replace('〒322-0011 ', ''); // 郵便番号を除去
  const mapsEmbedUrl = `https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // バリデーション
    if (!formData.name || !formData.email || !formData.message) {
      setSubmitStatus('error');
      setErrorMessage('必須項目を入力してください。');
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus('idle');
    setErrorMessage('');

    try {
      const formDataToSend = new FormData();
      if (formData.company) formDataToSend.append('company', formData.company);
      formDataToSend.append('name', formData.name);
      formDataToSend.append('email', formData.email);
      formDataToSend.append('message', formData.message);

      const response = await fetch('/api/contact.php', {
        method: 'POST',
        body: formDataToSend
      });

      // レスポンスがJSONかどうか確認
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        console.error('Non-JSON response:', text);
        setSubmitStatus('error');
        setErrorMessage(`サーバーエラーが発生しました（ステータス: ${response.status}）。PHPファイルが正しく実行されていない可能性があります。`);
        return;
      }

      const result = await response.json();

      if (result.ok) {
        setSubmitStatus('success');
        setFormData({
          company: '',
          name: '',
          email: '',
          message: ''
        });
        // 3秒後にメッセージを消す
        setTimeout(() => {
          setSubmitStatus('idle');
        }, 3000);
      } else {
        setSubmitStatus('error');
        setErrorMessage(result.message || '送信に失敗しました。しばらくしてから再度お試しください。');
      }
    } catch (error) {
      console.error('Fetch error:', error);
      setSubmitStatus('error');
      setErrorMessage('ネットワークエラーが発生しました。接続を確認してください。');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="pt-16 sm:pt-20 min-h-screen bg-gray-50">
      <div className="bg-white py-12 sm:py-16 px-4 sm:px-6 border-b border-gray-200">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-bold mb-2">お問い合わせ</h1>
          <p className="font-oswald text-gray-500 tracking-wider text-sm sm:text-base">CONTACT US</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 md:py-20 flex flex-col lg:flex-row gap-8 sm:gap-12 md:gap-16">
        
        {/* Contact Info */}
        <div className="lg:w-1/3 space-y-6 sm:space-y-8 order-2 lg:order-1">
          <div className="bg-white p-6 sm:p-8 shadow-sm">
             <h3 className="font-bold text-lg sm:text-xl mb-4 sm:mb-6">お電話でのお問い合わせ</h3>
             <div className="flex items-center gap-3 sm:gap-4 text-gray-600 mb-2">
               <Phone className="w-5 h-5 shrink-0" />
               <a href="tel:0289-62-0511" className="text-xl sm:text-2xl font-bold text-black hover:text-gray-700 active:text-gray-700 touch-manipulation">
                 0289-62-0511
               </a>
             </div>
             <p className="text-xs text-gray-400">受付時間：平日 8:00 - 17:00</p>
          </div>

          <div className="bg-white p-6 sm:p-8 shadow-sm">
             <h3 className="font-bold text-lg sm:text-xl mb-4 sm:mb-6">所在地</h3>
             <div className="flex items-start gap-3 sm:gap-4 text-gray-600 mb-4 sm:mb-6">
               <MapPin className="w-5 h-5 mt-1 shrink-0" />
               <p className="text-sm sm:text-base">{COMPANY_INFO.address}</p>
             </div>
             <div className="w-full h-48 sm:h-64 rounded overflow-hidden border border-gray-200">
               <iframe
                 src={mapsEmbedUrl}
                 width="100%"
                 height="100%"
                 style={{ border: 0 }}
                 allowFullScreen
                 loading="lazy"
                 referrerPolicy="no-referrer-when-downgrade"
                 className="w-full h-full"
                 title="所在地マップ"
               />
             </div>
          </div>
        </div>

        {/* Form */}
        <div className="lg:w-2/3 bg-white p-6 sm:p-8 md:p-12 shadow-sm order-1 lg:order-2">
           <p className="mb-6 sm:mb-8 text-gray-600 text-xs sm:text-sm leading-relaxed">
             加工のご依頼、お見積もり、その他ご相談など、お気軽にお問い合わせください。<br className="hidden sm:block"/>
             内容を確認次第、担当者よりご連絡させていただきます。
           </p>

           <form className="space-y-4 sm:space-y-6" onSubmit={handleSubmit}>
             {submitStatus === 'success' && (
               <div className="bg-green-50 border border-green-200 text-green-800 p-3 sm:p-4 rounded text-sm">
                 お問い合わせありがとうございます。送信が完了しました。
               </div>
             )}
             {submitStatus === 'error' && (
               <div className="bg-red-50 border border-red-200 text-red-800 p-3 sm:p-4 rounded text-sm">
                 {errorMessage}
               </div>
             )}
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
               <div className="space-y-2">
                 <label className="text-xs sm:text-sm font-bold block">会社名</label>
                 <input 
                   type="text" 
                   name="company"
                   value={formData.company}
                   onChange={handleChange}
                   className="w-full bg-gray-50 border border-gray-200 p-3 text-sm sm:text-base focus:outline-none focus:border-black transition-colors touch-manipulation" 
                   placeholder="貴社名" 
                 />
               </div>
               <div className="space-y-2">
                 <label className="text-xs sm:text-sm font-bold block">お名前 <span className="text-red-500">*</span></label>
                 <input 
                   type="text" 
                   name="name"
                   value={formData.name}
                   onChange={handleChange}
                   required
                   className="w-full bg-gray-50 border border-gray-200 p-3 text-sm sm:text-base focus:outline-none focus:border-black transition-colors touch-manipulation" 
                   placeholder="ご担当者様名" 
                 />
               </div>
             </div>

             <div className="space-y-2">
               <label className="text-xs sm:text-sm font-bold block">メールアドレス <span className="text-red-500">*</span></label>
               <input 
                 type="email" 
                 name="email"
                 value={formData.email}
                 onChange={handleChange}
                 required
                 className="w-full bg-gray-50 border border-gray-200 p-3 text-sm sm:text-base focus:outline-none focus:border-black transition-colors touch-manipulation" 
                 placeholder="example@company.com" 
               />
             </div>

             <div className="space-y-2">
               <label className="text-xs sm:text-sm font-bold block">お問い合わせ内容 <span className="text-red-500">*</span></label>
               <textarea 
                 rows={6} 
                 name="message"
                 value={formData.message}
                 onChange={handleChange}
                 required
                 className="w-full bg-gray-50 border border-gray-200 p-3 text-sm sm:text-base focus:outline-none focus:border-black transition-colors touch-manipulation resize-y" 
                 placeholder="ご依頼内容、図面の有無などをご記入ください"
               ></textarea>
             </div>

             <div className="space-y-4 pt-4 border-t border-gray-100">
                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-black text-white px-8 sm:px-10 py-3 sm:py-4 font-bold tracking-wider hover:bg-gray-800 active:bg-gray-800 transition-colors w-full md:w-auto disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base min-h-[48px] touch-manipulation"
                >
                  {isSubmitting ? '送信中...' : '送信する'}
                </button>
             </div>
           </form>
        </div>
      </div>
    </div>
  );
};
