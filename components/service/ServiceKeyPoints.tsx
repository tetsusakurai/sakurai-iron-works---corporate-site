import React from 'react';
import { PublicService } from '../../lib/ordersApi';

export const ServiceKeyPoints: React.FC<{ service: PublicService }> = ({ service }) => (
  <ul className="grid gap-3 sm:grid-cols-3">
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
  </ul>
);