import React from 'react';
import { PublicService } from '../../lib/ordersApi';

export const ServiceKeyPoints: React.FC<{ service: PublicService }> = ({ service }) => (
  <ul className={`grid gap-3 sm:grid-cols-2 ${service.pricePerKgYen > 0 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
    <li className="border border-gray-200 rounded-lg p-4 bg-gray-50">
      <p className="text-xs font-bold text-gray-500 mb-1">サイズ</p>
      <p className="text-sm font-semibold text-gray-900">
        {service.maxLengthMm}×{service.maxWidthMm}×{service.maxHeightMm}mm まで
      </p>
      <p className="text-xs text-gray-600 mt-1">向き変更可</p>
    </li>
    <li className="border border-gray-200 rounded-lg p-4 bg-gray-50">
      <p className="text-xs font-bold text-gray-500 mb-1">重量</p>
      <p className="text-sm font-semibold text-gray-900">1個 {service.maxWeightKg}kg まで</p>
    </li>
    <li className="border border-gray-200 rounded-lg p-4 bg-gray-50">
      <p className="text-xs font-bold text-gray-500 mb-1">材質</p>
      <p className="text-sm font-semibold text-gray-900">鉄鋼のみ</p>
      <p className="text-xs text-gray-600 mt-1">ステンレス・アルミ等は不可</p>
    </li>
    {service.pricePerKgYen > 0 && (
      <li className="border border-gray-200 rounded-lg p-4 bg-gray-50">
        <p className="text-xs font-bold text-gray-500 mb-1">料金の目安</p>
        <p className="text-sm font-semibold text-gray-900">
          {service.pricePerKgYen.toLocaleString()}円/kg（税別）
        </p>
        <p className="text-xs text-gray-600 mt-1">1個からWeb申込可</p>
        <p className="text-xs text-gray-600">
          サイズでは変わりません・最低{service.minPriceYen.toLocaleString()}円/ロット（少ロットは最低料金のためkg単価より高く見えることがあります）
        </p>
      </li>
    )}
  </ul>
);