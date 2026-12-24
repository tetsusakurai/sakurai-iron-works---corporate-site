import React, { useCallback, useEffect, useState } from 'react';

const STATUSES: Record<string, string> = {
  received: '受付',
  reviewing: '確認中（見積中）',
  confirmed: '確定',
  in_progress: '作業中',
  completed: '完了',
  delivered: '発送済・引渡済',
  cancelled: 'キャンセル',
};

type Tab = 'orders' | 'members' | 'calendar' | 'settings';

const PAYMENT_METHODS: Record<string, string> = {
  invoice: '請求書払い（後払い・見積なし）',
  card: 'クレジットカード',
  bank_transfer: '銀行振込（前払い）',
  cash: '持込時現金',
};

const PAYMENT_STATUSES: Record<string, string> = {
  unpaid: '未払い',
  invoiced: '請求済み',
  paid: '支払済み',
};

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { credentials: 'include', ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) } });
  if (path.includes('export_csv')) {
    return res as unknown as T;
  }
  const data = await res.json();
  if (!data.ok && path !== '/api/admin/session.php') {
    throw new Error(data.message || 'エラー');
  }
  return data as T;
}

export const AdminApp: React.FC = () => {
  const [authed, setAuthed] = useState(false);
  const [csrf, setCsrf] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [tab, setTab] = useState<Tab>('orders');
  const [orders, setOrders] = useState<Record<string, unknown>[]>([]);
  const [services, setServices] = useState<Record<string, unknown>[]>([]);
  const [filterService, setFilterService] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [q, setQ] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<Record<string, unknown> | null>(null);
  const [files, setFiles] = useState<Record<string, unknown>[]>([]);
  const [closures, setClosures] = useState<Record<string, unknown>[]>([]);
  const [newClosure, setNewClosure] = useState('');
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() + 1 };
  });
  const [calByDate, setCalByDate] = useState<Record<string, Record<string, unknown>[]>>({});
  const [members, setMembers] = useState<Record<string, unknown>[]>([]);
  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [adminMessage, setAdminMessage] = useState('');

  const refreshSession = useCallback(async () => {
    const data = await api<{ ok: boolean; authenticated?: boolean; csrfToken?: string; stripeConfigured?: boolean }>('/api/admin/session.php');
    if (data.authenticated) {
      setAuthed(true);
      setCsrf(data.csrfToken || '');
      setStripeConfigured(Boolean(data.stripeConfigured));
    }
  }, []);

  useEffect(() => {
    refreshSession().catch(() => undefined);
  }, [refreshSession]);

  const loadOrders = useCallback(async () => {
    const p = new URLSearchParams();
    if (filterService) p.set('service_id', filterService);
    if (filterStatus) p.set('status', filterStatus);
    if (q) p.set('q', q);
    const data = await api<{ orders: Record<string, unknown>[] }>(`/api/admin/orders.php?${p}`);
    setOrders(data.orders);
  }, [filterService, filterStatus, q]);

  const loadServices = useCallback(async () => {
    const data = await api<{ all: Record<string, unknown>[] }>('/api/admin/services.php');
    setServices(data.all);
  }, []);

  useEffect(() => {
    if (!authed) return;
    loadOrders().catch(console.error);
    loadServices().catch(console.error);
  }, [authed, loadOrders, loadServices]);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    try {
      const data = await api<{ csrfToken: string }>('/api/admin/login.php', {
        method: 'POST',
        body: JSON.stringify({ password }),
      });
      setCsrf(data.csrfToken);
      setAuthed(true);
      setPassword('');
      refreshSession().catch(() => undefined);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'ログイン失敗');
    }
  };

  const openDetail = async (id: number) => {
    setSelectedId(id);
    const data = await api<{ order: Record<string, unknown>; files: Record<string, unknown>[] }>(`/api/admin/orders.php?id=${id}`);
    setDetail(data.order);
    setFiles(data.files);
  };

  const patchOrder = async (patch: Record<string, unknown>) => {
    if (!selectedId) return;
    await api('/api/admin/orders.php', {
      method: 'PATCH',
      headers: { 'X-CSRF-Token': csrf },
      body: JSON.stringify({ id: selectedId, ...patch }),
    });
    await openDetail(selectedId);
    await loadOrders();
  };

  const loadMembers = useCallback(async () => {
    const data = await api<{ members: Record<string, unknown>[] }>('/api/admin/members.php');
    setMembers(data.members);
  }, []);

  useEffect(() => {
    if (authed && tab === 'members') loadMembers().catch((e) => setAdminMessage(e instanceof Error ? e.message : '会員を取得できません'));
  }, [authed, tab, loadMembers]);

  const loadSettings = async () => {
    const data = await api<{ settings: Record<string, string> }>('/api/admin/settings.php');
    setSettings(data.settings);
    const h = await api<{ closures: Record<string, unknown>[] }>('/api/admin/holidays.php');
    setClosures(h.closures);
  };

  useEffect(() => {
    if (authed && tab === 'settings') loadSettings().catch(console.error);
  }, [authed, tab]);

  const loadCalendar = async () => {
    const p = new URLSearchParams({
      year: String(calMonth.year),
      month: String(calMonth.month),
    });
    if (filterService) p.set('service_id', filterService);
    const data = await api<{ byDate: Record<string, Record<string, unknown>[]> }>(`/api/admin/calendar.php?${p}`);
    setCalByDate(data.byDate);
  };

  useEffect(() => {
    if (authed && tab === 'calendar') loadCalendar().catch(console.error);
  }, [authed, tab, calMonth, filterService]);

  if (!authed) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <form onSubmit={login} className="bg-white p-8 rounded shadow w-full max-w-sm space-y-4">
          <h1 className="text-lg font-bold">受注管理ログイン</h1>
          {loginError && <p className="text-red-600 text-sm">{loginError}</p>}
          <input type="password" className="w-full border p-2 rounded" placeholder="パスワード" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button type="submit" className="w-full bg-black text-white py-2 rounded">ログイン</button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="bg-black text-white px-4 py-3 flex flex-wrap gap-3 items-center justify-between">
        <span className="font-bold">櫻井鉄工所 受注管理</span>
        <nav className="flex gap-2 text-sm">
          {(['orders', 'members', 'calendar', 'settings'] as Tab[]).map((t) => (
            <button key={t} type="button" className={`px-3 py-1 rounded ${tab === t ? 'bg-white text-black' : 'bg-gray-800'}`} onClick={() => setTab(t)}>
              {t === 'orders' ? '一覧' : t === 'members' ? '会員' : t === 'calendar' ? 'カレンダー' : '設定'}
            </button>
          ))}
          <button
            type="button"
            className="px-3 py-1 rounded bg-gray-800"
            onClick={async () => {
              await api('/api/admin/logout.php', { method: 'POST', headers: { 'X-CSRF-Token': csrf } });
              setAuthed(false);
            }}
          >
            ログアウト
          </button>
        </nav>
      </header>

      <main className="max-w-6xl mx-auto p-4 space-y-4">
        {adminMessage && (
          <p className="text-sm bg-amber-50 border border-amber-200 rounded px-3 py-2">{adminMessage}</p>
        )}
        {tab === 'orders' && (
          <>
            <div className="flex flex-wrap gap-2 items-end bg-white p-4 rounded shadow">
              <select className="border p-2 rounded text-sm" value={filterService} onChange={(e) => setFilterService(e.target.value)}>
                <option value="">全サービス</option>
                {services.map((s) => (
                  <option key={String(s.id)} value={String(s.id)}>{String(s.name)}</option>
                ))}
              </select>
              <select className="border p-2 rounded text-sm" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="">全ステータス</option>
                {Object.entries(STATUSES).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
              <input className="border p-2 rounded text-sm flex-1 min-w-[140px]" placeholder="検索" value={q} onChange={(e) => setQ(e.target.value)} />
              <button type="button" className="bg-black text-white px-4 py-2 rounded text-sm" onClick={() => loadOrders()}>検索</button>
              <a className="text-sm underline py-2" href={`/api/admin/export_csv.php${filterService ? `?service_id=${filterService}` : ''}`}>CSV</a>
            </div>

            <div className="grid lg:grid-cols-2 gap-4">
              <div className="bg-white rounded shadow overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b text-left text-gray-500"><th className="p-2">受付番号</th><th className="p-2">サービス</th><th className="p-2">納品日</th><th className="p-2">状態</th><th className="p-2">支払</th></tr></thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr
                        key={String(o.id)}
                        className={`border-b hover:bg-gray-50 cursor-pointer ${Number(o.mail_failed) === 1 ? 'bg-red-50' : ''}`}
                        onClick={() => openDetail(Number(o.id))}
                      >
                        <td className="p-2">
                          {String(o.order_number)}
                          {Number(o.mail_failed) === 1 && (
                            <span className="ml-1 text-[10px] font-bold text-red-700 bg-red-100 px-1 rounded">メール失敗</span>
                          )}
                        </td>
                        <td className="p-2">{String(o.service_name)}</td>
                        <td className="p-2">{String(o.confirmed_delivery_date || o.desired_delivery_date)}</td>
                        <td className="p-2">{STATUSES[String(o.status)] || String(o.status)}</td>
                        <td className="p-2">
                          {PAYMENT_METHODS[String(o.payment_method)] || String(o.payment_method || '—')}
                          <span className="block text-xs text-gray-500">{PAYMENT_STATUSES[String(o.payment_status)] || String(o.payment_status || '')}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {detail && selectedId && (
                <div className="bg-white rounded shadow p-4 text-sm space-y-3">
                  <h2 className="font-bold">{String(detail.order_number)}</h2>
                  {Number(detail.mail_failed) === 1 && (
                    <p className="text-red-800 bg-red-100 border border-red-200 rounded px-3 py-2 font-semibold">
                      自動通知メールの送信に失敗しています。SMTP・迷惑メール設定を確認し、お客様へ手動でご連絡ください。
                    </p>
                  )}
                  <p>{String(detail.service_name)} · {String(detail.created_at)}</p>
                  <p>{String(detail.contact_name)} / {String(detail.email)} / {String(detail.phone)}</p>
                  <p className="whitespace-pre-wrap">{String(detail.shipping_address)}</p>
                  <p>
                    {String(detail.part_name)}
                    {detail.material ? `（${String(detail.material)}）` : ''}
                    {detail.dim_length_mm != null && detail.dim_width_mm != null && detail.dim_height_mm != null
                      ? ` ${String(detail.dim_length_mm)}×${String(detail.dim_width_mm)}×${String(detail.dim_height_mm)}mm`
                      : ''}
                    {detail.weight_kg != null ? ` ${String(detail.weight_kg)}kg` : ''}
                    {detail.quantity != null ? ` ×${String(detail.quantity)}` : ''}
                  </p>
                  <label className="block">ステータス
                    <select className="w-full border p-2 mt-1" value={String(detail.status)} onChange={(e) => patchOrder({ status: e.target.value })}>
                      {Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </label>
                  <label className="block">確定納品日
                    <input type="date" className="w-full border p-2 mt-1" defaultValue={String(detail.confirmed_delivery_date || '')} onBlur={(e) => patchOrder({ confirmed_delivery_date: e.target.value || null })} />
                  </label>
                  <label className="block">見積額（円）
                    <input type="number" className="w-full border p-2 mt-1" defaultValue={String(detail.quoted_amount_yen ?? '')} onBlur={(e) => patchOrder({ quoted_amount_yen: e.target.value ? Number(e.target.value) : null })} />
                  </label>
                  <label className="block">確定額（円）
                    <input type="number" className="w-full border p-2 mt-1" defaultValue={String(detail.confirmed_amount_yen ?? '')} onBlur={(e) => patchOrder({ confirmed_amount_yen: e.target.value ? Number(e.target.value) : null })} />
                  </label>
                  <label className="block">支払方法
                    <select className="w-full border p-2 mt-1" value={String(detail.payment_method || 'bank_transfer')} onChange={(e) => patchOrder({ payment_method: e.target.value })}>
                      {Object.entries(PAYMENT_METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </label>
                  <label className="block">支払状況
                    <select className="w-full border p-2 mt-1" value={String(detail.payment_status || 'unpaid')} onChange={(e) => patchOrder({ payment_status: e.target.value })}>
                      {Object.entries(PAYMENT_STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </label>
                  {(() => {
                    const base = Number(detail.confirmed_amount_yen ?? detail.quoted_amount_yen ?? 0);
                    if (!base) return null;
                    const withTax = Math.ceil(base / 0.9604);
                    const noTax = Math.ceil(base / 0.964);
                    return (
                      <p className="text-xs text-gray-600 bg-gray-50 border rounded px-3 py-2">
                        クレカ手数料込み金額の目安: <strong>{withTax.toLocaleString()}円</strong>
                        （手数料3.6%＋消費税目安・実質3.96%、確定額÷0.9604）
                        ／消費税なし計算 {noTax.toLocaleString()}円（÷0.964）。
                        見積時にこの分を含めた金額を提示するか判断してください。
                      </p>
                    );
                  })()}
                  {String(detail.payment_method) === 'card' && (
                    <div className="space-y-2">
                      {!stripeConfigured && (
                        <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-2">
                          Stripe未設定です。private/config.php の stripe.secret_key / webhook_secret を設定すると決済リンクを作成できます。
                        </p>
                      )}
                      <button
                        type="button"
                        disabled={!stripeConfigured || String(detail.payment_status) === 'paid'}
                        className="bg-black text-white px-4 py-2 rounded text-sm disabled:opacity-50"
                        onClick={async () => {
                          try {
                            const data = await api<{ url: string; mailFailed: boolean }>('/api/admin/stripe_link.php', {
                              method: 'POST',
                              headers: { 'X-CSRF-Token': csrf },
                              body: JSON.stringify({ id: selectedId }),
                            });
                            setAdminMessage(data.mailFailed ? `決済リンクを作成しましたがメール送信に失敗しました: ${data.url}` : '決済リンクを作成し、申込者へメール送信しました。');
                            await openDetail(selectedId);
                            await loadOrders();
                          } catch (e) {
                            setAdminMessage(e instanceof Error ? e.message : '決済リンクを作成できませんでした');
                          }
                        }}
                      >
                        決済リンクを作成・送信
                      </button>
                      {detail.stripe_payment_link_url ? (
                        <p className="text-xs break-all">
                          作成済みリンク: <a className="underline" href={String(detail.stripe_payment_link_url)} target="_blank" rel="noreferrer">{String(detail.stripe_payment_link_url)}</a>
                        </p>
                      ) : null}
                    </div>
                  )}
                  <label className="block">社内メモ
                    <textarea className="w-full border p-2 mt-1" rows={3} defaultValue={String(detail.internal_memo ?? '')} onBlur={(e) => patchOrder({ internal_memo: e.target.value })} />
                  </label>
                  {files.length > 0 && (
                    <ul className="list-disc pl-4">
                      {files.map((f) => (
                        <li key={String(f.id)}><a className="underline" href={`/api/admin/file.php?id=${f.id}`} target="_blank" rel="noreferrer">{String(f.original_name)}</a></li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </>
        )}

        {tab === 'members' && (
          <div className="bg-white rounded shadow overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-gray-500">
                  <th className="p-2">会社名</th><th className="p-2">担当者</th><th className="p-2">連絡先</th>
                  <th className="p-2">申込件数</th><th className="p-2">請求書払い</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <tr key={String(m.id)} className="border-b">
                    <td className="p-2">{String(m.company_name || '（個人）')}</td>
                    <td className="p-2">{String(m.contact_person)}</td>
                    <td className="p-2">{String(m.email)}<span className="block text-xs text-gray-500">{String(m.phone)}</span></td>
                    <td className="p-2">{String(m.order_count)}</td>
                    <td className="p-2">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={Number(m.invoice_payment_allowed) === 1}
                          onChange={async (e) => {
                            await api('/api/admin/members.php', {
                              method: 'PATCH',
                              headers: { 'X-CSRF-Token': csrf },
                              body: JSON.stringify({ id: m.id, invoice_payment_allowed: e.target.checked }),
                            });
                            await loadMembers();
                          }}
                        />
                        可
                      </label>
                    </td>
                  </tr>
                ))}
                {members.length === 0 && (
                  <tr><td className="p-4 text-gray-500" colSpan={5}>会員はまだいません。</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'calendar' && (
          <div className="bg-white p-4 rounded shadow space-y-3">
            <div className="flex gap-2 items-center">
              <button type="button" onClick={() => setCalMonth((m) => (m.month === 1 ? { year: m.year - 1, month: 12 } : { year: m.year, month: m.month - 1 }))}>←</button>
              <span>{calMonth.year}年{calMonth.month}月</span>
              <button type="button" onClick={() => setCalMonth((m) => (m.month === 12 ? { year: m.year + 1, month: 1 } : { year: m.year, month: m.month + 1 }))}>→</button>
            </div>
            {Object.keys(calByDate).sort().map((date) => (
              <div key={date} className="border-t pt-2">
                <p className="font-medium">{date}</p>
                <ul className="text-sm text-gray-700">
                  {(calByDate[date] || []).map((o) => (
                    <li key={String(o.id)}>{String(o.order_number)} {String(o.part_name)}（{STATUSES[String(o.status)]}）</li>
                  ))}
                </ul>
              </div>
            ))}
            {Object.keys(calByDate).length === 0 && <p className="text-gray-500 text-sm">該当なし</p>}
          </div>
        )}

        {tab === 'settings' && (
          <div className="bg-white p-4 rounded shadow space-y-6 text-sm">
            <section>
              <h2 className="font-bold mb-2">全体設定</h2>
              <label className="block mb-2">受付締切
                <input className="border p-2 w-full mt-1" value={settings.order_cutoff_time || ''} onChange={(e) => setSettings((s) => ({ ...s, order_cutoff_time: e.target.value }))} />
              </label>
              <label className="block mb-2">宅配到着想定（営業日・最短希望日に加算）
                <input className="border p-2 w-full mt-1" value={settings.shipping_inbound_business_days || ''} onChange={(e) => setSettings((s) => ({ ...s, shipping_inbound_business_days: e.target.value }))} />
              </label>
              <label className="flex items-center gap-2 mb-2">
                <input
                  type="checkbox"
                  checked={(settings.pickup_rush_enabled || '1') === '1'}
                  onChange={(e) => setSettings((s) => ({ ...s, pickup_rush_enabled: e.target.checked ? '1' : '0' }))}
                />
                短納期：枠が空きなら標準納期より前も受付（持込の当日はTEL・翌日以降はWeb／宅配は到着想定日以降）
              </label>
              <label className="block mb-2">短納期の割増率（%・見積案内用）
                <input
                  className="border p-2 w-full mt-1"
                  value={settings.pickup_rush_surcharge_percent ?? '50'}
                  onChange={(e) => setSettings((s) => ({ ...s, pickup_rush_surcharge_percent: e.target.value }))}
                />
              </label>
              <label className="block mb-2">通知先メール
                <input className="border p-2 w-full mt-1" value={settings.order_notify_email || ''} onChange={(e) => setSettings((s) => ({ ...s, order_notify_email: e.target.value }))} />
              </label>
              <label className="flex items-center gap-2 mb-2">
                <input type="checkbox" checked={(settings.status_change_email_enabled || '1') === '1'} onChange={(e) => setSettings((s) => ({ ...s, status_change_email_enabled: e.target.checked ? '1' : '0' }))} />
                ステータス変更時に申込者へメール
              </label>
              <button type="button" className="bg-black text-white px-4 py-2 rounded" onClick={() => api('/api/admin/settings.php', { method: 'PATCH', headers: { 'X-CSRF-Token': csrf }, body: JSON.stringify(settings) })}>保存</button>
            </section>
            <section>
              <h2 className="font-bold mb-2">臨時休業日</h2>
              <div className="flex gap-2 mb-2">
                <input type="date" className="border p-2" value={newClosure} onChange={(e) => setNewClosure(e.target.value)} />
                <button type="button" className="border px-3 rounded" onClick={async () => {
                  await api('/api/admin/holidays.php', { method: 'POST', headers: { 'X-CSRF-Token': csrf }, body: JSON.stringify({ closure_date: newClosure }) });
                  setNewClosure('');
                  await loadSettings();
                }}>追加</button>
              </div>
              <ul className="space-y-1">
                {closures.map((c) => (
                  <li key={String(c.id)} className="flex justify-between">
                    <span>{String(c.closure_date)} {String(c.label || '')}</span>
                    <button type="button" className="text-red-600" onClick={async () => {
                      await api('/api/admin/holidays.php', { method: 'DELETE', headers: { 'X-CSRF-Token': csrf }, body: JSON.stringify({ id: c.id }) });
                      await loadSettings();
                    }}>削除</button>
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h2 className="font-bold mb-2">サービス別設定</h2>
              {services.map((s) => (
                <div key={String(s.id)} className="border p-3 rounded mb-2">
                  <p className="font-medium">{String(s.name)} ({String(s.slug)})</p>
                  <div className="grid sm:grid-cols-2 gap-2 mt-2">
                    <label>1日上限<input type="number" className="border p-1 w-full" defaultValue={Number(s.dailyOrderLimit)} onBlur={async (e) => {
                      await api('/api/admin/services.php', { method: 'PATCH', headers: { 'X-CSRF-Token': csrf }, body: JSON.stringify({ id: s.id, daily_order_limit: Number(e.target.value) }) });
                      await loadServices();
                    }} /></label>
                    <label>標準納期(営業日)<input type="number" className="border p-1 w-full" defaultValue={Number(s.standardLeadBusinessDays)} onBlur={async (e) => {
                      await api('/api/admin/services.php', { method: 'PATCH', headers: { 'X-CSRF-Token': csrf }, body: JSON.stringify({ id: s.id, standard_lead_business_days: Number(e.target.value) }) });
                    }} /></label>
                    <label>最低料金<input type="number" className="border p-1 w-full" defaultValue={Number(s.minPriceYen)} onBlur={async (e) => {
                      await api('/api/admin/services.php', { method: 'PATCH', headers: { 'X-CSRF-Token': csrf }, body: JSON.stringify({ id: s.id, min_price_yen: Number(e.target.value) }) });
                    }} /></label>
                    <label>kg単価（Web見積・税別）<input type="number" className="border p-1 w-full" defaultValue={Number(s.pricePerKgYen ?? 0)} onBlur={async (e) => {
                      await api('/api/admin/services.php', { method: 'PATCH', headers: { 'X-CSRF-Token': csrf }, body: JSON.stringify({ id: s.id, price_per_kg_yen: Number(e.target.value) }) });
                      await loadServices();
                    }} /></label>
                    <label className="flex items-center gap-2 mt-4">公開<input type="checkbox" defaultChecked={Boolean(s.isPublished)} onChange={async (e) => {
                      await api('/api/admin/services.php', { method: 'PATCH', headers: { 'X-CSRF-Token': csrf }, body: JSON.stringify({ id: s.id, is_published: e.target.checked }) });
                      await loadServices();
                    }} /></label>
                  </div>
                </div>
              ))}
            </section>
          </div>
        )}
      </main>
    </div>
  );
};