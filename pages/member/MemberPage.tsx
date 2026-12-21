import React, { useEffect, useState } from 'react';
import {
  Member,
  MemberOrder,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PaymentMethod,
  fetchMemberOrders,
  fetchMemberSession,
  loginMember,
  logoutMember,
  registerMember,
  requestPasswordReset,
  resetPassword,
  updateMember,
} from '../../lib/memberApi';
import { MemberScreen, SiteLocation } from '../../lib/routing';

const inputClass = 'w-full border border-gray-300 p-3 rounded text-base min-h-[48px]';
const buttonClass =
  'w-full bg-black text-white px-8 py-3 min-h-[48px] rounded-lg font-semibold text-base disabled:opacity-50';

interface Props {
  screen: MemberScreen;
  onNavigate: (loc: SiteLocation) => void;
}

export const MemberPage: React.FC<Props> = ({ screen, onNavigate }) => {
  const [member, setMember] = useState<Member | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [orders, setOrders] = useState<MemberOrder[]>([]);
  const [statusLabels, setStatusLabels] = useState<Record<string, string>>({});

  const fillProfile = (m: Member) => {
    setCompanyName(m.companyName ?? '');
    setContactPerson(m.contactPerson);
    setPhone(m.phone);
    setShippingAddress(m.shippingAddress);
  };

  useEffect(() => {
    fetchMemberSession()
      .then((s) => {
        setMember(s.member);
        if (s.member) fillProfile(s.member);
      })
      .catch(() => setMember(null))
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (screen === 'mypage' && member) {
      fetchMemberOrders()
        .then((d) => {
          setOrders(d.orders);
          setStatusLabels(d.statusLabels);
        })
        .catch((e) => setError(e instanceof Error ? e.message : '履歴を取得できませんでした'));
    }
  }, [screen, member]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : '処理に失敗しました');
    } finally {
      setBusy(false);
    }
  };

  const profile = () => ({
    company_name: companyName,
    contact_person: contactPerson,
    phone,
    shipping_address: shippingAddress,
  });

  const wrap = (title: string, children: React.ReactNode) => (
    <div className="pt-24 pb-16 max-w-2xl mx-auto px-4 sm:px-6 space-y-5">
      <h1 className="text-2xl sm:text-3xl font-mincho">{title}</h1>
      {error && <p className="text-red-600 text-sm">{error}</p>}
      {message && (
        <p className="text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg p-3">{message}</p>
      )}
      {children}
    </div>
  );

  if (!loaded) {
    return wrap('会員ページ', <p className="text-gray-500 text-sm">読み込み中…</p>);
  }

  if (screen === 'password-reset') {
    const token = new URLSearchParams(window.location.search).get('token') ?? '';
    if (!token) {
      return wrap(
        'パスワード再設定',
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              const d = await requestPasswordReset(email);
              setMessage(d.message);
            });
          }}
        >
          <p className="text-sm text-gray-600">登録済みメールアドレスへ再設定リンクを送ります。</p>
          <input required type="email" placeholder="メールアドレス *" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
          <button type="submit" disabled={busy} className={buttonClass}>再設定リンクを送信</button>
        </form>
      );
    }
    return wrap(
      '新しいパスワードの設定',
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            const d = await resetPassword(token, password);
            setMember(d.member);
            fillProfile(d.member);
            onNavigate({ type: 'member', screen: 'mypage' });
          });
        }}
      >
        <input required type="password" placeholder="新しいパスワード（8文字以上）*" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        <button type="submit" disabled={busy} className={buttonClass}>設定してログイン</button>
      </form>
    );
  }

  if (screen === 'register' && !member) {
    return wrap(
      '会員登録',
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            const d = await registerMember(email, password, profile());
            setMember(d.member);
            fillProfile(d.member);
            onNavigate({ type: 'member', screen: 'mypage' });
          });
        }}
      >
        <p className="text-sm text-gray-600">
          登録すると、申込フォームに連絡先が自動入力されます。請求書払いは登録後、当社の承認が必要です。
        </p>
        <input required type="email" placeholder="メールアドレス *" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        <input required type="password" placeholder="パスワード（8文字以上）*" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        <input placeholder="会社名（任意）" className={inputClass} value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
        <input required placeholder="担当者名 *" className={inputClass} value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} />
        <input required type="tel" placeholder="電話番号 *" className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} />
        <textarea required placeholder="住所（返送先）*" className={`${inputClass} min-h-[80px]`} rows={2} value={shippingAddress} onChange={(e) => setShippingAddress(e.target.value)} />
        <button type="submit" disabled={busy} className={buttonClass}>登録する</button>
        <p className="text-sm">
          登録済みの方は{' '}
          <button type="button" className="underline" onClick={() => onNavigate({ type: 'member', screen: 'login' })}>
            ログイン
          </button>
        </p>
      </form>
    );
  }

  if (!member) {
    return wrap(
      'ログイン',
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            const d = await loginMember(email, password);
            setMember(d.member);
            fillProfile(d.member);
            onNavigate({ type: 'member', screen: 'mypage' });
          });
        }}
      >
        <input required type="email" placeholder="メールアドレス *" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        <input required type="password" placeholder="パスワード *" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        <button type="submit" disabled={busy} className={buttonClass}>ログイン</button>
        <p className="text-sm space-x-4">
          <button type="button" className="underline" onClick={() => onNavigate({ type: 'member', screen: 'register' })}>
            会員登録
          </button>
          <button type="button" className="underline" onClick={() => onNavigate({ type: 'member', screen: 'password-reset' })}>
            パスワードを忘れた方
          </button>
        </p>
        <p className="text-sm text-gray-600">登録なし（ゲスト）でも申込できます。</p>
      </form>
    );
  }

  return wrap(
    'マイページ',
    <div className="space-y-8">
      <p className="text-sm text-gray-700">
        {member.companyName ? `${member.companyName} / ` : ''}
        {member.contactPerson} 様（{member.email}）
        {member.invoicePaymentAllowed && (
          <span className="ml-2 text-xs font-bold text-green-800 bg-green-100 px-2 py-1 rounded">請求書払い可</span>
        )}
      </p>

      <button
        type="button"
        className={buttonClass}
        onClick={() => onNavigate({ type: 'service', slug: 'kurozome', screen: 'order' })}
      >
        黒染めを申し込む（連絡先は自動入力）
      </button>

      <section className="space-y-3">
        <h2 className="font-bold text-lg">申込履歴</h2>
        {orders.length === 0 ? (
          <p className="text-sm text-gray-500">申込履歴はまだありません。</p>
        ) : (
          <div className="overflow-x-auto border border-gray-200 rounded-lg">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b bg-gray-50 text-gray-600">
                  <th className="px-3 py-2">受付番号</th>
                  <th className="px-3 py-2">状態</th>
                  <th className="px-3 py-2">希望納品日</th>
                  <th className="px-3 py-2">金額</th>
                  <th className="px-3 py-2">支払</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {orders.map((o) => (
                  <tr key={o.order_number}>
                    <td className="px-3 py-2">{o.order_number}</td>
                    <td className="px-3 py-2">{statusLabels[o.status] ?? o.status}</td>
                    <td className="px-3 py-2">{o.confirmed_delivery_date || o.desired_delivery_date}</td>
                    <td className="px-3 py-2">
                      {o.confirmed_amount_yen != null
                        ? `${Number(o.confirmed_amount_yen).toLocaleString()}円`
                        : o.quoted_amount_yen != null
                          ? `見積 ${Number(o.quoted_amount_yen).toLocaleString()}円`
                          : '—'}
                    </td>
                    <td className="px-3 py-2">
                      {PAYMENT_METHOD_LABELS[o.payment_method as PaymentMethod] ?? o.payment_method}
                      <span className="block text-xs text-gray-500">
                        {PAYMENT_STATUS_LABELS[o.payment_status] ?? o.payment_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            const d = await updateMember(profile());
            setMember(d.member);
            fillProfile(d.member);
            setMessage('登録情報を保存しました。');
          });
        }}
      >
        <h2 className="font-bold text-lg">登録情報</h2>
        <input placeholder="会社名（任意）" className={inputClass} value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
        <input required placeholder="担当者名 *" className={inputClass} value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} />
        <input required type="tel" placeholder="電話番号 *" className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} />
        <textarea required placeholder="住所（返送先）*" className={`${inputClass} min-h-[80px]`} rows={2} value={shippingAddress} onChange={(e) => setShippingAddress(e.target.value)} />
        <button type="submit" disabled={busy} className={buttonClass}>保存する</button>
      </form>

      <button
        type="button"
        className="text-sm underline min-h-[44px]"
        onClick={() =>
          void run(async () => {
            await logoutMember();
            setMember(null);
            onNavigate({ type: 'member', screen: 'login' });
          })
        }
      >
        ログアウト
      </button>
    </div>
  );
};
