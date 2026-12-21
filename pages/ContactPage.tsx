import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Phone, MapPin, X, Paperclip } from 'lucide-react';
import { COMPANY_INFO } from '../constants';

/** private/lib/policy.php と一致 */
const MAX_FILES = 5;
const MAX_TOTAL_BYTES = 10 * 1024 * 1024;
const MAX_FILE_BYTES = 10 * 1024 * 1024;

const ALLOWED_EXTENSIONS = [
  'pdf', 'dxf', 'dwg', 'stp', 'step', 'igs', 'iges',
  'jpg', 'jpeg', 'png', 'xlsx', 'docx', 'zip',
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getExtension(name: string): string {
  const parts = name.split('.');
  if (parts.length < 2) return '';
  return parts.pop()!.toLowerCase();
}

function mapServerMessage(error?: string, message?: string): string {
  if (message) return message;
  switch (error) {
    case 'payload_too_large':
      return 'ファイルの合計サイズが大きすぎます（10MB以内）。';
    case 'too_many_requests':
      return '送信回数の上限です。しばらくしてから、またはお電話（0289-62-0511）でご連絡ください。';
    case 'form_expired':
      return '時間が経過しました。ページを再読み込みしてから送信してください。';
    default:
      return '送信に失敗しました。しばらくしてから再度お試しください。';
  }
}

export const ContactPage: React.FC = () => {
  const [formData, setFormData] = useState({
    company: '',
    name: '',
    email: '',
    message: '',
  });
  const [attachments, setAttachments] = useState<File[]>([]);
  const [attachmentError, setAttachmentError] = useState('');
  const [faxExt, setFaxExt] = useState('');
  const [formTime, setFormTime] = useState(() => String(Date.now()));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const address = COMPANY_INFO.address.replace('〒322-0011 ', '');
  const mapsEmbedUrl = `https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`;

  const validateAndMergeFiles = useCallback((incoming: FileList | File[]): File[] | null => {
    const list = Array.from(incoming);
    const errors: string[] = [];
    const next: File[] = [...attachments];

    for (const file of list) {
      const ext = getExtension(file.name);
      if (!ALLOWED_EXTENSIONS.includes(ext)) {
        errors.push(`「${file.name}」は対応していない形式です。`);
        continue;
      }
      if (file.size <= 0) {
        errors.push(`「${file.name}」は空のファイルです。`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        errors.push(`「${file.name}」は10MBを超えています。`);
        continue;
      }
      const dupIndex = next.findIndex((f) => f.name === file.name && f.size === file.size);
      if (dupIndex >= 0) {
        continue;
      }
      if (next.length >= MAX_FILES) {
        errors.push('添付は最大5ファイルまでです。');
        break;
      }
      const newTotal = next.reduce((s, f) => s + f.size, 0) + file.size;
      if (newTotal > MAX_TOTAL_BYTES) {
        errors.push('添付ファイルの合計は10MB以内にしてください。');
        break;
      }
      next.push(file);
    }

    if (errors.length > 0) {
      setAttachmentError(errors[0]);
      return null;
    }
    setAttachmentError('');
    return next;
  }, [attachments]);

  const handleFilesAdded = (files: FileList | File[]) => {
    const merged = validateAndMergeFiles(files);
    if (merged) setAttachments(merged);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
    setAttachmentError('');
  };

  const resetForm = () => {
    setFormData({ company: '', name: '', email: '', message: '' });
    setAttachments([]);
    setFaxExt('');
    setAttachmentError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.email || !formData.message) {
      setSubmitStatus('error');
      setErrorMessage('必須項目を入力してください。');
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus('idle');
    setErrorMessage('');
    setAttachmentError('');

    try {
      const formDataToSend = new FormData();
      if (formData.company) formDataToSend.append('company', formData.company);
      formDataToSend.append('name', formData.name);
      formDataToSend.append('email', formData.email);
      formDataToSend.append('message', formData.message);
      formDataToSend.append('form_time', formTime);
      formDataToSend.append('fax_ext', faxExt);
      attachments.forEach((file) => formDataToSend.append('attachments[]', file));

      const response = await fetch('/api/contact.php', {
        method: 'POST',
        body: formDataToSend,
      });

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        setSubmitStatus('error');
        setErrorMessage(
          `サーバーエラーが発生しました（ステータス: ${response.status}）。`
        );
        return;
      }

      const result = await response.json();

      if (result.ok) {
        resetForm();
        setSubmitStatus('success');
      } else {
        setSubmitStatus('error');
        setErrorMessage(mapServerMessage(result.error, result.message));
      }
    } catch (error) {
      console.error('Fetch error:', error);
      setSubmitStatus('error');
      setErrorMessage('ネットワークエラーが発生しました。接続を確認してください。');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openFilePicker = () => fileInputRef.current?.click();

  const onDropZoneKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openFilePicker();
    }
  };

  useEffect(() => {
    if (submitStatus === 'success') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [submitStatus]);

  return (
    <div className="pt-16 sm:pt-20 min-h-screen bg-gray-50">
      <div className="bg-white py-12 sm:py-16 px-4 sm:px-6 border-b border-gray-200">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-bold mb-2">お問い合わせ</h1>
          <p className="font-oswald text-gray-500 tracking-wider text-sm sm:text-base">CONTACT US</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 md:py-20 flex flex-col lg:flex-row gap-8 sm:gap-12 md:gap-16">
        <div className="lg:w-1/3 space-y-6 sm:space-y-8 order-2 lg:order-1">
          <div className="bg-white p-6 sm:p-8 shadow-sm">
            <h3 className="font-bold text-lg sm:text-xl mb-4 sm:mb-6">お電話でのお問い合わせ</h3>
            <div className="flex items-center gap-3 sm:gap-4 text-gray-600 mb-2">
              <Phone className="w-5 h-5 shrink-0" />
              <a
                href="tel:0289-62-0511"
                className="text-xl sm:text-2xl font-bold text-black hover:text-gray-700 active:text-gray-700 touch-manipulation"
              >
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

        <div className="lg:w-2/3 bg-white p-6 sm:p-8 md:p-12 shadow-sm order-1 lg:order-2">
          <p className="mb-6 sm:mb-8 text-gray-600 text-xs sm:text-sm leading-relaxed">
            加工のご依頼、お見積もり、その他ご相談など、お気軽にお問い合わせください。
            <br className="hidden sm:block" />
            内容を確認次第、担当者よりご連絡させていただきます。
          </p>

          {submitStatus === 'success' ? (
            <div
              className="bg-green-50 border border-green-200 text-green-900 p-6 sm:p-8 rounded text-sm leading-relaxed"
              role="status"
            >
              <p className="font-bold text-base sm:text-lg mb-3">送信が完了しました</p>
              <p className="mb-2">お問い合わせありがとうございます。内容を確認のうえ、担当者よりご連絡いたします。</p>
              <p>
                お急ぎの場合は{' '}
                <a href="tel:0289-62-0511" className="font-bold underline">
                  0289-62-0511
                </a>{' '}
                までご連絡ください（平日 8:00〜17:00）。
              </p>
              <button
                type="button"
                className="mt-6 text-sm font-bold underline hover:text-green-800"
                onClick={() => {
                  setSubmitStatus('idle');
                  setFormTime(String(Date.now()));
                }}
              >
                別のお問い合わせを送る
              </button>
            </div>
          ) : (
            <form
              className="space-y-4 sm:space-y-6"
              onSubmit={handleSubmit}
              aria-busy={isSubmitting}
              noValidate
            >
              {submitStatus === 'error' && (
                <div className="bg-red-50 border border-red-200 text-red-800 p-3 sm:p-4 rounded text-sm" role="alert">
                  {errorMessage}
                </div>
              )}

              <motionFields formData={formData} handleChange={handleChange} />

              <div className="space-y-2">
                <label htmlFor="contact-message" className="text-xs sm:text-sm font-bold block">
                  お問い合わせ内容 <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="contact-message"
                  rows={6}
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  required
                  className="w-full bg-gray-50 border border-gray-200 p-3 text-sm sm:text-base focus:outline-none focus:border-black transition-colors touch-manipulation resize-y"
                  placeholder="ご依頼内容、加工条件、納期の目安などをご記入ください"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="contact-file-input" className="text-xs sm:text-sm font-bold block">
                  図面・資料の添付（任意）
                </label>
                <p className="text-xs text-gray-600">見積用の図面や仕様書を添付できます（任意）</p>

                <input
                  ref={fileInputRef}
                  id="contact-file-input"
                  type="file"
                  multiple
                  className="sr-only"
                  accept={ALLOWED_EXTENSIONS.map((e) => `.${e}`).join(',')}
                  onChange={(e) => {
                    if (e.target.files?.length) handleFilesAdded(e.target.files);
                    e.target.value = '';
                  }}
                />

                <div
                  role="button"
                  tabIndex={0}
                  onKeyDown={onDropZoneKeyDown}
                  onClick={openFilePicker}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOver(true);
                  }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragOver(false);
                    if (e.dataTransfer.files.length) handleFilesAdded(e.dataTransfer.files);
                  }}
                  className={`border-2 border-dashed rounded p-6 sm:p-8 text-center cursor-pointer transition-colors touch-manipulation ${
                    isDragOver ? 'border-black bg-gray-100' : 'border-gray-200 bg-gray-50 hover:border-gray-400'
                  }`}
                >
                  <Paperclip className="w-6 h-6 mx-auto mb-2 text-gray-500" aria-hidden />
                  <p className="text-sm font-medium text-gray-800">PDF・DXF・DWG など（下記参照）</p>
                  <p className="text-xs text-gray-600 mt-2 max-sm:inline sm:hidden">タップしてファイルを選択</p>
                  <p className="text-xs text-gray-600 mt-2 hidden sm:inline">ドラッグ＆ドロップ、またはクリックして選択</p>
                </div>

                {attachmentError && (
                  <p className="text-xs text-red-600" role="alert">
                    {attachmentError}
                  </p>
                )}

                {attachments.length > 0 && (
                  <ul className="space-y-2 border border-gray-100 rounded divide-y divide-gray-100">
                    {attachments.map((file, index) => (
                      <li key={`${file.name}-${file.size}-${index}`} className="flex items-center justify-between gap-3 p-3 text-sm">
                        <span className="truncate text-gray-800">
                          {file.name}{' '}
                          <span className="text-gray-500">({formatFileSize(file.size)})</span>
                        </span>
                        <button
                          type="button"
                          className="shrink-0 p-2 text-gray-500 hover:text-black touch-manipulation"
                          aria-label={`${file.name} を削除`}
                          onClick={() => removeAttachment(index)}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <p className="text-xs text-gray-600 leading-relaxed">
                  <span className="font-bold">対応形式:</span> PDF / DXF / DWG / STEP(STP) / IGES(IGS) / JPG / PNG /
                  Excel(xlsx) / Word(docx) / ZIP
                  <br />
                  <span className="font-bold">制限:</span> 最大5ファイル・合計10MB（1ファイル10MBまで）
                  <br />
                  これを超える場合は{' '}
                  <a href="tel:0289-62-0511" className="underline">
                    0289-62-0511
                  </a>{' '}
                  へご相談ください。HEIC形式には対応しておりません。
                </p>
              </div>

              <input
                type="text"
                name="fax_ext"
                value={faxExt}
                onChange={(e) => setFaxExt(e.target.value)}
                autoComplete="off"
                tabIndex={-1}
                aria-hidden
                className="absolute opacity-0 pointer-events-none h-0 w-0 overflow-hidden"
              />
              <input type="hidden" name="form_time" value={formTime} readOnly />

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
          )}
        </div>
      </div>
    </div>
  );
};

const motionFields: React.FC<{
  formData: { company: string; name: string; email: string; message: string };
  handleChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
}> = ({ formData, handleChange }) => (
  <>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
      <div className="space-y-2">
        <label htmlFor="contact-company" className="text-xs sm:text-sm font-bold block">
          会社名
        </label>
        <input
          id="contact-company"
          type="text"
          name="company"
          value={formData.company}
          onChange={handleChange}
          className="w-full bg-gray-50 border border-gray-200 p-3 text-sm sm:text-base focus:outline-none focus:border-black transition-colors touch-manipulation"
          placeholder="貴社名"
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="contact-name" className="text-xs sm:text-sm font-bold block">
          お名前 <span className="text-red-500">*</span>
        </label>
        <input
          id="contact-name"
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
      <label htmlFor="contact-email" className="text-xs sm:text-sm font-bold block">
        メールアドレス <span className="text-red-500">*</span>
      </label>
      <input
        id="contact-email"
        type="email"
        name="email"
        value={formData.email}
        onChange={handleChange}
        required
        className="w-full bg-gray-50 border border-gray-200 p-3 text-sm sm:text-base focus:outline-none focus:border-black transition-colors touch-manipulation"
        placeholder="example@company.com"
      />
    </div>
  </>
);